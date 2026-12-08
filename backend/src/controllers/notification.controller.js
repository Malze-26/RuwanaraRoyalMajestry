const svc = require('../services/notification.service');
const { sendSuccess } = require('../utils/apiResponse');

const toId = (v) => Number.parseInt(v, 10);
const clamp = (v, min, max, d) => { const n = Number.parseInt(v, 10); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d; };

exports.list = async (req, res, next) => {
  try {
    const data = await svc.listMyNotifications(req.user.id, {
      page: clamp(req.query.page, 1, 100000, 1),
      limit: clamp(req.query.limit, 1, 50, 20),
      unreadOnly: req.query.unread === 'true',
    });
    return sendSuccess(res, { data });
  } catch (e) { return next(e); }
};

exports.unreadCount = async (req, res, next) => {
  try { return sendSuccess(res, { data: { count: await svc.unreadCount(req.user.id) } }); } catch (e) { return next(e); }
};

exports.markRead = async (req, res, next) => {
  try { await svc.markRead(req.user.id, toId(req.params.id)); return sendSuccess(res, { message: 'Marked as read' }); } catch (e) { return next(e); }
};

exports.markAllRead = async (req, res, next) => {
  try { return sendSuccess(res, { message: 'All notifications marked as read', data: { updated: await svc.markAllRead(req.user.id) } }); } catch (e) { return next(e); }
};

exports.remove = async (req, res, next) => {
  try { await svc.removeNotification(req.user.id, toId(req.params.id)); return sendSuccess(res, { message: 'Notification deleted' }); } catch (e) { return next(e); }
};
