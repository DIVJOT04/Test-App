const Task = require('../models/Task');
const {
  sendSuccess,
  sendCreated,
  sendError,
  sendNotFound,
  sendPaginated,
} = require('../utils/response');
const mongoose = require('mongoose');

/**
 * GET /api/tasks
 * List tasks with search, filter, and pagination
 */
const getTasks = async (req, res) => {
  try {
    const {
      search,
      status,
      priority,
      tags,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      page = 1,
      limit = 20,
    } = req.query;

    const query = { user: req.userId };

    // Text search
    if (search && search.trim()) {
      query.$text = { $search: search.trim() };
    }

    // Status filter
    if (status && ['todo', 'in_progress', 'review', 'done'].includes(status)) {
      query.status = status;
    }

    // Priority filter
    if (priority && ['low', 'medium', 'high', 'urgent'].includes(priority)) {
      query.priority = priority;
    }

    // Tags filter
    if (tags) {
      const tagArray = Array.isArray(tags) ? tags : tags.split(',').map((t) => t.trim());
      query.tags = { $in: tagArray };
    }

    // Sorting
    const allowedSortFields = ['createdAt', 'updatedAt', 'title', 'priority', 'dueDate', 'status'];
    const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    const sort = { [sortField]: sortOrder === 'asc' ? 1 : -1 };

    // If text search, add relevance score sorting
    if (search) {
      sort.score = { $meta: 'textScore' };
    }

    // Pagination
    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    const [tasks, totalCount] = await Promise.all([
      Task.find(query)
        .sort(sort)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Task.countDocuments(query),
    ]);

    const totalPages = Math.ceil(totalCount / limitNum);

    return sendPaginated(
      res,
      tasks,
      {
        page: pageNum,
        limit: limitNum,
        total: totalCount,
        totalPages,
        hasNextPage: pageNum < totalPages,
        hasPrevPage: pageNum > 1,
      },
      'Tasks fetched successfully'
    );
  } catch (error) {
    console.error('Get tasks error:', error);
    return sendError(res, 'Failed to fetch tasks', 500);
  }
};

/**
 * POST /api/tasks
 * Create a new task
 */
const createTask = async (req, res) => {
  try {
    const { title, description, status, priority, tags, dueDate } = req.body;

    const task = await Task.create({
      title,
      description,
      status,
      priority,
      tags: tags || [],
      dueDate: dueDate || null,
      user: req.userId,
    });

    return sendCreated(res, { task }, 'Task created successfully');
  } catch (error) {
    return sendError(res, error.message || 'Failed to create task', 500);
  }
};

/**
 * GET /api/tasks/:id
 * Get a single task
 */
const getTask = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, 'Invalid task ID', 400);
    }

    const task = await Task.findOne({ _id: id, user: req.userId });
    if (!task) return sendNotFound(res, 'Task not found');

    return sendSuccess(res, { task });
  } catch (error) {
    return sendError(res, 'Failed to fetch task', 500);
  }
};

/**
 * PUT /api/tasks/:id
 * Update a task (full update)
 */
const updateTask = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, 'Invalid task ID', 400);
    }

    const allowedFields = ['title', 'description', 'status', 'priority', 'tags', 'dueDate'];
    const updates = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const task = await Task.findOneAndUpdate(
      { _id: id, user: req.userId },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!task) return sendNotFound(res, 'Task not found');

    return sendSuccess(res, { task }, 'Task updated successfully');
  } catch (error) {
    return sendError(res, error.message || 'Failed to update task', 500);
  }
};

/**
 * DELETE /api/tasks/:id
 * Delete a task
 */
const deleteTask = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, 'Invalid task ID', 400);
    }

    const task = await Task.findOneAndDelete({ _id: id, user: req.userId });
    if (!task) return sendNotFound(res, 'Task not found');

    return sendSuccess(res, { taskId: id }, 'Task deleted successfully');
  } catch (error) {
    return sendError(res, 'Failed to delete task', 500);
  }
};

/**
 * DELETE /api/tasks
 * Bulk delete tasks
 */
const bulkDeleteTasks = async (req, res) => {
  try {
    const { ids } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return sendError(res, 'Task IDs array is required', 400);
    }

    const validIds = ids.filter((id) => mongoose.Types.ObjectId.isValid(id));

    const result = await Task.deleteMany({
      _id: { $in: validIds },
      user: req.userId,
    });

    return sendSuccess(res, { deletedCount: result.deletedCount }, 'Tasks deleted successfully');
  } catch (error) {
    return sendError(res, 'Failed to delete tasks', 500);
  }
};

/**
 * GET /api/tasks/stats
 * Get task statistics
 */
const getTaskStats = async (req, res) => {
  try {
    const [stats] = await Task.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(req.userId) } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          byStatus: {
            $push: '$status',
          },
          byPriority: {
            $push: '$priority',
          },
          overdue: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $lt: ['$dueDate', new Date()] },
                    { $ne: ['$status', 'done'] },
                    { $ne: ['$dueDate', null] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]);

    if (!stats) {
      return sendSuccess(res, {
        total: 0,
        byStatus: { todo: 0, in_progress: 0, review: 0, done: 0 },
        byPriority: { low: 0, medium: 0, high: 0, urgent: 0 },
        overdue: 0,
      });
    }

    // Process status counts
    const statusCounts = { todo: 0, in_progress: 0, review: 0, done: 0 };
    stats.byStatus.forEach((s) => {
      if (statusCounts[s] !== undefined) statusCounts[s]++;
    });

    const priorityCounts = { low: 0, medium: 0, high: 0, urgent: 0 };
    stats.byPriority.forEach((p) => {
      if (priorityCounts[p] !== undefined) priorityCounts[p]++;
    });

    return sendSuccess(res, {
      total: stats.total,
      byStatus: statusCounts,
      byPriority: priorityCounts,
      overdue: stats.overdue,
      completionRate:
        stats.total > 0 ? Math.round((statusCounts.done / stats.total) * 100) : 0,
    });
  } catch (error) {
    return sendError(res, 'Failed to fetch stats', 500);
  }
};

module.exports = {
  getTasks,
  createTask,
  getTask,
  updateTask,
  deleteTask,
  bulkDeleteTasks,
  getTaskStats,
};
