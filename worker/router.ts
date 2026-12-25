import { getAdminSession } from './auth';
import type { Env } from './env';
import {
  handleAdminCleanup,
  handleAdminCollect,
  handleAdminCreateCategory,
  handleAdminCreateSource,
  handleAdminCreateUser,
  handleAdminDeleteArticle,
  handleAdminDeleteSource,
  handleAdminDeleteUser,
  handleAdminExport,
  handleAdminListArticles,
  handleAdminListCategories,
  handleAdminListReports,
  handleAdminListSources,
  handleAdminListUsers,
  handleAdminLogin,
  handleAdminLogout,
  handleAdminLogs,
  handleAdminMe,
  handleAdminMetrics,
  handleAdminTestFeed,
  handleAdminUpdateArticle,
  handleAdminUpdateReport,
  handleAdminUpdateSettings,
  handleAdminUpdateSource,
  handleAdminUpdateUser,
} from './routes/admin';
import {
  handleGetArticle,
  handleGetCluster,
  handleGetRelated,
  handleGetSettings,
  handleGetStatus,
  handleListCategories,
  handleListNews,
  handleListSources,
  handleListTags,
  handleSubmitReport,
  handleTrackBookmark,
  handleTrackClick,
} from './routes/public';
import { handleSearch, handleSearchSuggest } from './routes/search';
import { errorResponse, isValidSlug } from './security';

export async function routeApi(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const method = request.method.toUpperCase();

  // Optional /api/v1 prefix normalization
  const apiPath = path.startsWith('/api/v1/') ? `/api/${path.slice(8)}` : path;

  // --- Admin Auth (accessible before login) ---
  if (method === 'POST' && apiPath === '/api/admin/login') {
    return handleAdminLogin(request, env);
  }
  if (method === 'POST' && apiPath === '/api/admin/logout') {
    return handleAdminLogout(request);
  }
  if (method === 'GET' && apiPath === '/api/admin/me') {
    return handleAdminMe(request, env);
  }

  // Require valid signed session for all portal & API endpoints (private site gate)
  const session = await getAdminSession(request, env);
  if (!session) {
    return errorResponse('Authentication required. Please sign in to access TechPulse AI.', 401, 'UNAUTHORIZED');
  }

  // --- Public news endpoints ---
  if (method === 'GET' && apiPath === '/api/news') {
    return handleListNews(request, env, ctx);
  }
  if (method === 'GET' && apiPath === '/api/news/latest') {
    return handleListNews(request, env, ctx, 'latest');
  }
  if (method === 'GET' && apiPath === '/api/news/trending') {
    return handleListNews(request, env, ctx, 'trending');
  }
  if (method === 'GET' && apiPath === '/api/news/breaking') {
    return handleListNews(request, env, ctx, 'breaking');
  }
  if (method === 'GET' && apiPath === '/api/news/featured') {
    return handleListNews(request, env, ctx, 'featured');
  }
  if (method === 'GET' && apiPath === '/api/news/editors-picks') {
    return handleListNews(request, env, ctx, 'editors-picks');
  }
  if (method === 'GET' && apiPath === '/api/news/most-read') {
    return handleListNews(request, env, ctx, 'most-read');
  }

  const newsRelatedMatch = /^\/api\/news\/([^/]+)\/related$/.exec(apiPath);
  if (method === 'GET' && newsRelatedMatch) {
    return handleGetRelated(env, decodeURIComponent(newsRelatedMatch[1]));
  }

  const newsClickMatch = /^\/api\/news\/([^/]+)\/click$/.exec(apiPath);
  if (method === 'POST' && newsClickMatch) {
    return handleTrackClick(request, env, decodeURIComponent(newsClickMatch[1]));
  }

  const newsBookmarkMatch = /^\/api\/news\/([^/]+)\/bookmark$/.exec(apiPath);
  if (method === 'POST' && newsBookmarkMatch) {
    return handleTrackBookmark(request, env, decodeURIComponent(newsBookmarkMatch[1]));
  }

  const newsDetailMatch = /^\/api\/news\/([^/]+)$/.exec(apiPath);
  if (method === 'GET' && newsDetailMatch) {
    return handleGetArticle(request, env, decodeURIComponent(newsDetailMatch[1]));
  }

  // --- Categories, Tags, Sources, Stories ---
  if (method === 'GET' && apiPath === '/api/categories') {
    return handleListCategories(request, env, ctx);
  }
  const catNewsMatch = /^\/api\/categories\/([^/]+)\/news$/.exec(apiPath);
  if (method === 'GET' && catNewsMatch) {
    const slug = decodeURIComponent(catNewsMatch[1]);
    if (!isValidSlug(slug)) return errorResponse('Invalid category slug', 400);
    return handleListNews(request, env, ctx, undefined, slug);
  }
  if (method === 'GET' && apiPath === '/api/tags') {
    return handleListTags(request, env, ctx);
  }
  if (method === 'GET' && apiPath === '/api/sources') {
    return handleListSources(request, env, ctx);
  }
  const storyMatch = /^\/api\/stories\/([^/]+)$/.exec(apiPath);
  if (method === 'GET' && storyMatch) {
    return handleGetCluster(env, decodeURIComponent(storyMatch[1]));
  }

  // --- Search ---
  if (method === 'GET' && apiPath === '/api/search') {
    return handleSearch(request, env);
  }
  if (method === 'GET' && apiPath === '/api/search/suggest') {
    return handleSearchSuggest(request, env);
  }

  // --- Status, Settings & Reports ---
  if (method === 'GET' && apiPath === '/api/status') {
    return handleGetStatus(request, env, ctx);
  }
  if (method === 'GET' && apiPath === '/api/settings') {
    return handleGetSettings(env);
  }
  if (method === 'POST' && apiPath === '/api/reports') {
    return handleSubmitReport(request, env);
  }

  // --- Protected Admin Endpoints ---
  if (method === 'GET' && apiPath === '/api/admin/metrics') {
    return handleAdminMetrics(request, env);
  }
  if (method === 'POST' && apiPath === '/api/admin/collect') {
    return handleAdminCollect(request, env);
  }
  if (method === 'POST' && apiPath === '/api/admin/cleanup') {
    return handleAdminCleanup(request, env);
  }
  if (method === 'GET' && apiPath === '/api/admin/logs') {
    return handleAdminLogs(request, env);
  }
  if (method === 'GET' && apiPath === '/api/admin/sources') {
    return handleAdminListSources(request, env);
  }
  if (method === 'POST' && apiPath === '/api/admin/sources') {
    return handleAdminCreateSource(request, env);
  }
  if (method === 'POST' && apiPath === '/api/admin/sources/test') {
    return handleAdminTestFeed(request, env);
  }
  const adminSrcMatch = /^\/api\/admin\/sources\/(\d+)$/.exec(apiPath);
  if (adminSrcMatch) {
    const id = Number.parseInt(adminSrcMatch[1], 10);
    if (method === 'PATCH') return handleAdminUpdateSource(request, env, id);
    if (method === 'DELETE') return handleAdminDeleteSource(request, env, id);
  }

  if (method === 'GET' && apiPath === '/api/admin/articles') {
    return handleAdminListArticles(request, env);
  }
  const adminArtMatch = /^\/api\/admin\/articles\/([^/]+)$/.exec(apiPath);
  if (adminArtMatch) {
    const id = decodeURIComponent(adminArtMatch[1]);
    if (method === 'PATCH') return handleAdminUpdateArticle(request, env, id);
    if (method === 'DELETE') return handleAdminDeleteArticle(request, env, id);
  }

  if (method === 'GET' && apiPath === '/api/admin/categories') {
    return handleAdminListCategories(request, env);
  }
  if (method === 'POST' && apiPath === '/api/admin/categories') {
    return handleAdminCreateCategory(request, env);
  }

  if (method === 'GET' && apiPath === '/api/admin/reports') {
    return handleAdminListReports(request, env);
  }
  const adminRepMatch = /^\/api\/admin\/reports\/(\d+)$/.exec(apiPath);
  if (method === 'PATCH' && adminRepMatch) {
    return handleAdminUpdateReport(request, env, Number.parseInt(adminRepMatch[1], 10));
  }

  if (method === 'PUT' && apiPath === '/api/admin/settings') {
    return handleAdminUpdateSettings(request, env);
  }
  if (method === 'GET' && apiPath === '/api/admin/export') {
    return handleAdminExport(request, env);
  }

  if (method === 'GET' && apiPath === '/api/admin/users') {
    return handleAdminListUsers(request, env);
  }
  if (method === 'POST' && apiPath === '/api/admin/users') {
    return handleAdminCreateUser(request, env);
  }
  const adminUserMatch = /^\/api\/admin\/users\/(\d+)$/.exec(apiPath);
  if (adminUserMatch) {
    const id = Number.parseInt(adminUserMatch[1], 10);
    if (method === 'PATCH') return handleAdminUpdateUser(request, env, id);
    if (method === 'DELETE') return handleAdminDeleteUser(request, env, id);
  }

  return errorResponse(`API route not found: ${method} ${path}`, 404, 'NOT_FOUND');
}
