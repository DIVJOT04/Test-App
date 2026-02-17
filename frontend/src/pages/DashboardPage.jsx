import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { tasksAPI } from '../services/api';
import toast from 'react-hot-toast';
import { format, isAfter, parseISO } from 'date-fns';

// ─── Icons ───────────────────────────────────────────────────────────────────
const Icon = {
  Plus: () => <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4"/></svg>,
  Search: () => <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path strokeLinecap="round" d="m21 21-4.35-4.35"/></svg>,
  X: () => <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" d="M18 6L6 18M6 6l12 12"/></svg>,
  Check: () => <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg>,
  Edit: () => <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>,
  Trash: () => <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>,
  Filter: () => <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"/></svg>,
  LogOut: () => <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>,
  User: () => <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>,
  Calendar: () => <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
};

// ─── Constants ───────────────────────────────────────────────────────────────
const STATUSES = ['todo', 'in_progress', 'review', 'done'];
const PRIORITIES = ['low', 'medium', 'high', 'urgent'];

const STATUS_CONFIG = {
  todo: { label: 'To Do', color: 'bg-ink-700 text-ink-300', dot: 'bg-ink-400' },
  in_progress: { label: 'In Progress', color: 'bg-amber-400/10 text-amber-400', dot: 'bg-amber-400' },
  review: { label: 'Review', color: 'bg-violet-400/10 text-violet-400', dot: 'bg-violet-400' },
  done: { label: 'Done', color: 'bg-volt-400/10 text-volt-400', dot: 'bg-volt-400' },
};

const PRIORITY_CONFIG = {
  low: { label: 'Low', color: 'text-ink-400', dot: 'bg-ink-400' },
  medium: { label: 'Medium', color: 'text-amber-400', dot: 'bg-amber-400' },
  high: { label: 'High', color: 'text-coral-400', dot: 'bg-coral-400' },
  urgent: { label: 'Urgent', color: 'text-red-400', dot: 'bg-red-500' },
};

// ─── Task Modal ───────────────────────────────────────────────────────────────
function TaskModal({ task, onClose, onSave }) {
  const [form, setForm] = useState({
    title: task?.title || '',
    description: task?.description || '',
    status: task?.status || 'todo',
    priority: task?.priority || 'medium',
    tags: task?.tags?.join(', ') || '',
    dueDate: task?.dueDate ? task.dueDate.split('T')[0] : '',
  });
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.title.trim()) e.title = 'Title is required';
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setIsSaving(true);
    const data = {
      ...form,
      tags: form.tags ? form.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
      dueDate: form.dueDate || null,
    };

    const success = await onSave(data);
    setIsSaving(false);
    if (success) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink-950/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-ink-900 border border-white/10 rounded-2xl shadow-2xl animate-scale-in overflow-hidden">
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/5">
          <h2 className="font-display text-lg font-bold text-ink-50">
            {task ? 'Edit Task' : 'New Task'}
          </h2>
          <button onClick={onClose} className="text-ink-400 hover:text-ink-100 transition-colors p-1 rounded-lg hover:bg-white/5">
            <Icon.X />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
          {/* Title */}
          <div className="flex flex-col gap-1.5">
            <label className="text-ink-300 text-xs font-medium uppercase tracking-wider">Title *</label>
            <input
              value={form.title}
              onChange={(e) => { setForm(p => ({...p, title: e.target.value})); if(errors.title) setErrors(p=>({...p,title:''})); }}
              placeholder="What needs to be done?"
              className={`input-field ${errors.title ? 'border-coral-500/50' : ''}`}
              autoFocus
            />
            {errors.title && <span className="text-coral-400 text-xs">{errors.title}</span>}
          </div>

          {/* Description */}
          <div className="flex flex-col gap-1.5">
            <label className="text-ink-300 text-xs font-medium uppercase tracking-wider">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm(p => ({...p, description: e.target.value}))}
              placeholder="Add more details..."
              rows={3}
              className="input-field resize-none"
            />
          </div>

          {/* Status + Priority */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-ink-300 text-xs font-medium uppercase tracking-wider">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm(p => ({...p, status: e.target.value}))}
                className="input-field"
              >
                {STATUSES.map(s => (
                  <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-ink-300 text-xs font-medium uppercase tracking-wider">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm(p => ({...p, priority: e.target.value}))}
                className="input-field"
              >
                {PRIORITIES.map(p => (
                  <option key={p} value={p}>{PRIORITY_CONFIG[p].label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Tags + Due Date */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-ink-300 text-xs font-medium uppercase tracking-wider">Tags</label>
              <input
                value={form.tags}
                onChange={(e) => setForm(p => ({...p, tags: e.target.value}))}
                placeholder="design, api, bug"
                className="input-field"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-ink-300 text-xs font-medium uppercase tracking-wider">Due Date</label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm(p => ({...p, dueDate: e.target.value}))}
                className="input-field"
              />
            </div>
          </div>

          <div className="flex gap-3 mt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">
              Cancel
            </button>
            <button type="submit" disabled={isSaving} className="btn-primary flex-1">
              {isSaving ? (
                <div className="w-4 h-4 border-2 border-ink-900/40 border-t-ink-900 rounded-full animate-spin" />
              ) : task ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Task Card ────────────────────────────────────────────────────────────────
function TaskCard({ task, onEdit, onDelete, onStatusChange }) {
  const [isDeleting, setIsDeleting] = useState(false);
  const statusCfg = STATUS_CONFIG[task.status];
  const priorityCfg = PRIORITY_CONFIG[task.priority];
  const isOverdue = task.dueDate && task.status !== 'done' && isAfter(new Date(), parseISO(task.dueDate));

  const handleDelete = async () => {
    setIsDeleting(true);
    await onDelete(task._id);
  };

  const nextStatus = { todo: 'in_progress', in_progress: 'review', review: 'done', done: 'todo' };

  return (
    <div className="group card p-4 hover:border-white/10 hover:shadow-card-hover transition-all duration-200 animate-fade-in">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-start gap-2.5 flex-1 min-w-0">
          {/* Quick status toggle */}
          <button
            onClick={() => onStatusChange(task._id, nextStatus[task.status])}
            className={`mt-0.5 flex-shrink-0 w-4 h-4 rounded border transition-all ${
              task.status === 'done'
                ? 'bg-volt-400 border-volt-400 flex items-center justify-center'
                : 'border-ink-600 hover:border-volt-400'
            }`}
          >
            {task.status === 'done' && <Icon.Check />}
          </button>

          <div className="flex-1 min-w-0">
            <p className={`text-sm font-medium leading-snug ${task.status === 'done' ? 'text-ink-500 line-through' : 'text-ink-100'}`}>
              {task.title}
            </p>
            {task.description && (
              <p className="text-ink-500 text-xs mt-1 line-clamp-2">{task.description}</p>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
          <button
            onClick={() => onEdit(task)}
            className="p-1.5 text-ink-500 hover:text-ink-200 hover:bg-white/5 rounded-lg transition-all"
          >
            <Icon.Edit />
          </button>
          <button
            onClick={handleDelete}
            disabled={isDeleting}
            className="p-1.5 text-ink-500 hover:text-coral-400 hover:bg-coral-500/10 rounded-lg transition-all"
          >
            {isDeleting ? (
              <div className="w-3.5 h-3.5 border border-coral-400/50 border-t-coral-400 rounded-full animate-spin" />
            ) : <Icon.Trash />}
          </button>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className={`tag ${statusCfg.color}`}>
          <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${statusCfg.dot}`} />
          {statusCfg.label}
        </span>

        <span className={`tag text-xs bg-transparent ${priorityCfg.color}`}>
          <span className={`w-1.5 h-1.5 rounded-full mr-1 ${priorityCfg.dot}`} />
          {priorityCfg.label}
        </span>

        {task.tags?.slice(0, 2).map((tag) => (
          <span key={tag} className="tag bg-ink-800 text-ink-400">#{tag}</span>
        ))}

        {task.dueDate && (
          <span className={`ml-auto tag ${isOverdue ? 'bg-coral-500/10 text-coral-400' : 'bg-ink-800 text-ink-500'} font-mono`}>
            <Icon.Calendar />
            <span className="ml-1">{format(parseISO(task.dueDate), 'MMM d')}</span>
          </span>
        )}
      </div>
    </div>
  );
}

// ─── Stats Card ───────────────────────────────────────────────────────────────
function StatsCard({ label, value, color, sub }) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between mb-3">
        <span className="text-ink-400 text-xs font-medium uppercase tracking-wider">{label}</span>
        <span className={`w-2 h-2 rounded-full ${color} mt-1`} />
      </div>
      <div className={`font-display text-3xl font-bold ${color.replace('bg-', 'text-')}`}>{value}</div>
      {sub && <div className="text-ink-600 text-xs mt-1">{sub}</div>}
    </div>
  );
}

// ─── Dashboard Page ───────────────────────────────────────────────────────────
export default function DashboardPage() {
  const { user, stats, logout, refreshStats } = useAuth();
  const navigate = useNavigate();

  const [tasks, setTasks] = useState([]);
  const [taskStats, setTaskStats] = useState(null);
  const [pagination, setPagination] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [page, setPage] = useState(1);

  // Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  const searchTimeout = useRef(null);
  const [searchInput, setSearchInput] = useState('');

  // Debounce search
  const handleSearchChange = (e) => {
    setSearchInput(e.target.value);
    clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(() => {
      setSearch(e.target.value);
      setPage(1);
    }, 400);
  };

  // Load tasks
  const loadTasks = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = { page, limit: 12, sortBy, sortOrder: 'desc' };
      if (search) params.search = search;
      if (filterStatus) params.status = filterStatus;
      if (filterPriority) params.priority = filterPriority;

      const res = await tasksAPI.getAll(params);
      setTasks(res.data.data);
      setPagination(res.data.pagination);
    } catch {
      toast.error('Failed to load tasks');
    } finally {
      setIsLoading(false);
    }
  }, [page, search, filterStatus, filterPriority, sortBy]);

  const loadStats = useCallback(async () => {
    try {
      const res = await tasksAPI.getStats();
      setTaskStats(res.data.data);
    } catch {}
  }, []);

  useEffect(() => { loadTasks(); }, [loadTasks]);
  useEffect(() => { loadStats(); }, [loadStats]);

  const handleCreateTask = async (data) => {
    try {
      await tasksAPI.create(data);
      toast.success('Task created!');
      loadTasks();
      loadStats();
      refreshStats();
      return true;
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to create task');
      return false;
    }
  };

  const handleUpdateTask = async (data) => {
    try {
      await tasksAPI.update(editingTask._id, data);
      toast.success('Task updated!');
      loadTasks();
      loadStats();
      return true;
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to update task');
      return false;
    }
  };

  const handleDeleteTask = async (id) => {
    try {
      await tasksAPI.delete(id);
      setTasks((p) => p.filter((t) => t._id !== id));
      toast.success('Task deleted');
      loadStats();
      refreshStats();
    } catch {
      toast.error('Failed to delete task');
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      await tasksAPI.update(id, { status: newStatus });
      setTasks((prev) => prev.map((t) => t._id === id ? { ...t, status: newStatus } : t));
      if (newStatus === 'done') toast.success('Task completed! ✓', { duration: 2000 });
      loadStats();
      refreshStats();
    } catch {
      toast.error('Failed to update status');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const openCreateModal = () => { setEditingTask(null); setModalOpen(true); };
  const openEditModal = (task) => { setEditingTask(task); setModalOpen(true); };

  const activeFilters = [filterStatus, filterPriority, search].filter(Boolean).length;

  return (
    <div className="min-h-screen bg-ink-950">
      {/* Top Nav */}
      <nav className="sticky top-0 z-40 border-b border-white/5 glass">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-volt-400 rounded-lg flex items-center justify-center flex-shrink-0">
              <svg width="18" height="18" fill="none" stroke="#090910" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
            </div>
            <span className="font-display font-bold text-ink-50">TaskFlow</span>
          </div>

          <div className="flex items-center gap-2">
            <Link to="/profile" className="flex items-center gap-2 px-3 py-2 rounded-xl text-ink-400 hover:text-ink-100 hover:bg-white/5 transition-all text-sm">
              <div className="w-7 h-7 bg-gradient-to-br from-volt-400/30 to-volt-500/20 rounded-full flex items-center justify-center text-volt-400 text-xs font-bold border border-volt-400/20">
                {user?.name?.[0]?.toUpperCase() || '?'}
              </div>
              <span className="hidden sm:block">{user?.name?.split(' ')[0]}</span>
            </Link>
            <button
              onClick={handleLogout}
              className="p-2.5 text-ink-500 hover:text-ink-200 hover:bg-white/5 rounded-xl transition-all"
              title="Logout"
            >
              <Icon.LogOut />
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Header + Stats */}
        <div className="mb-8">
          <div className="flex items-start justify-between mb-6">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink-50 mb-1">
                My Tasks
              </h1>
              <p className="text-ink-400 text-sm">
                {stats?.completionRate !== undefined
                  ? `${stats.completionRate}% completed · ${stats.totalTasks} total tasks`
                  : 'Track your work'}
              </p>
            </div>
            <button onClick={openCreateModal} className="btn-primary">
              <Icon.Plus />
              <span className="hidden sm:block">New Task</span>
            </button>
          </div>

          {/* Stats Grid */}
          {taskStats && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
              <StatsCard label="To Do" value={taskStats.byStatus.todo} color="bg-ink-400" />
              <StatsCard label="In Progress" value={taskStats.byStatus.in_progress} color="bg-amber-400" />
              <StatsCard label="Done" value={taskStats.byStatus.done} color="bg-volt-400"
                sub={`${taskStats.completionRate}% rate`}
              />
              <StatsCard label="Overdue" value={taskStats.overdue} color="bg-coral-400" />
            </div>
          )}
        </div>

        {/* Search + Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-500 pointer-events-none">
              <Icon.Search />
            </div>
            <input
              value={searchInput}
              onChange={handleSearchChange}
              placeholder="Search tasks..."
              className="input-field pl-10"
            />
          </div>

          <div className="flex gap-2">
            <select
              value={filterStatus}
              onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }}
              className="input-field w-auto min-w-[120px] cursor-pointer"
            >
              <option value="">All Status</option>
              {STATUSES.map(s => (
                <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>
              ))}
            </select>

            <select
              value={filterPriority}
              onChange={(e) => { setFilterPriority(e.target.value); setPage(1); }}
              className="input-field w-auto min-w-[120px] cursor-pointer"
            >
              <option value="">All Priority</option>
              {PRIORITIES.map(p => (
                <option key={p} value={p}>{PRIORITY_CONFIG[p].label}</option>
              ))}
            </select>

            {activeFilters > 0 && (
              <button
                onClick={() => { setFilterStatus(''); setFilterPriority(''); setSearch(''); setSearchInput(''); setPage(1); }}
                className="btn-secondary whitespace-nowrap"
              >
                <Icon.X />
                Clear ({activeFilters})
              </button>
            )}
          </div>
        </div>

        {/* Sort bar */}
        <div className="flex items-center justify-between mb-4">
          <p className="text-ink-500 text-xs">
            {pagination ? `${pagination.total} task${pagination.total !== 1 ? 's' : ''}` : ''}
          </p>
          <div className="flex items-center gap-2">
            <span className="text-ink-600 text-xs">Sort:</span>
            {['createdAt', 'dueDate', 'priority', 'title'].map((s) => (
              <button
                key={s}
                onClick={() => setSortBy(s)}
                className={`text-xs px-2.5 py-1 rounded-lg transition-all ${
                  sortBy === s
                    ? 'bg-volt-400/10 text-volt-400 border border-volt-400/20'
                    : 'text-ink-500 hover:text-ink-300'
                }`}
              >
                {s === 'createdAt' ? 'Date' : s === 'dueDate' ? 'Due' : s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Task Grid */}
        {isLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="card p-4 space-y-3">
                <div className="skeleton h-4 w-3/4 rounded" />
                <div className="skeleton h-3 w-full rounded" />
                <div className="skeleton h-3 w-1/2 rounded" />
                <div className="flex gap-2">
                  <div className="skeleton h-5 w-16 rounded" />
                  <div className="skeleton h-5 w-12 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : tasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 bg-ink-900 rounded-2xl flex items-center justify-center mb-4 border border-white/5">
              <svg width="28" height="28" fill="none" stroke="#4f4f84" strokeWidth="1.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <h3 className="font-display text-lg font-semibold text-ink-300 mb-2">
              {activeFilters > 0 ? 'No tasks match your filters' : 'No tasks yet'}
            </h3>
            <p className="text-ink-600 text-sm mb-6 max-w-sm">
              {activeFilters > 0
                ? 'Try adjusting or clearing your filters to see more tasks.'
                : 'Create your first task to get started tracking your work.'}
            </p>
            {activeFilters > 0 ? (
              <button onClick={() => { setFilterStatus(''); setFilterPriority(''); setSearch(''); setSearchInput(''); }} className="btn-secondary">
                Clear filters
              </button>
            ) : (
              <button onClick={openCreateModal} className="btn-primary">
                <Icon.Plus /> Create first task
              </button>
            )}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {tasks.map((task) => (
              <TaskCard
                key={task._id}
                task={task}
                onEdit={openEditModal}
                onDelete={handleDeleteTask}
                onStatusChange={handleStatusChange}
              />
            ))}
          </div>
        )}

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-8">
            <button
              onClick={() => setPage((p) => p - 1)}
              disabled={!pagination.hasPrevPage}
              className="btn-secondary px-4 py-2 text-sm disabled:opacity-40"
            >
              ← Prev
            </button>
            <span className="text-ink-400 text-sm px-3 font-mono">
              {pagination.page} / {pagination.totalPages}
            </span>
            <button
              onClick={() => setPage((p) => p + 1)}
              disabled={!pagination.hasNextPage}
              className="btn-secondary px-4 py-2 text-sm disabled:opacity-40"
            >
              Next →
            </button>
          </div>
        )}
      </div>

      {/* Task Modal */}
      {modalOpen && (
        <TaskModal
          task={editingTask}
          onClose={() => { setModalOpen(false); setEditingTask(null); }}
          onSave={editingTask ? handleUpdateTask : handleCreateTask}
        />
      )}
    </div>
  );
}
