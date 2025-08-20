/*
Job Application Tracker
Single-file React app (default export App) suitable for preview in the canvas.

Features:
- Dashboard (list of job applications)
- Add Job page (form)
- Job Details page (view/edit/delete)
- React Router for navigation
- Global state via Context API
- localStorage persistence
- Responsive layout using Tailwind CSS
- Export / Import JSON backup

How to use this file:
- If you paste this into a Vite or create-react-app project, make sure Tailwind CSS is configured.
- Dependencies: react, react-dom, react-router-dom
- No external state library used (Context API used instead)

This file exports a default React component `App` that contains the whole UI. You can split it into multiple files in a real project.
*/

import React, { useEffect, useState, useContext, createContext, useReducer } from 'react';
import { BrowserRouter, Routes, Route, Link, useNavigate, useParams } from 'react-router-dom';

// ---------------------- Utilities ----------------------
const STORAGE_KEY = 'job_applications_v1';

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

function formatDateInput(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toISOString().slice(0, 10);
}

function friendlyDate(dateStr) {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString();
  } catch (e) {
    return dateStr;
  }
}

// ---------------------- Context & Reducer ----------------------
const JobContext = createContext();

function jobsReducer(state, action) {
  switch (action.type) {
    case 'load':
      return action.payload || [];
    case 'add':
      return [action.payload, ...state];
    case 'update':
      return state.map((j) => (j.id === action.payload.id ? action.payload : j));
    case 'delete':
      return state.filter((j) => j.id !== action.payload);
    case 'replace_all':
      return action.payload || [];
    default:
      return state;
  }
}

export function JobProvider({ children }) {
  const [jobs, dispatch] = useReducer(jobsReducer, []);

  // load from localStorage once
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        dispatch({ type: 'load', payload: parsed });
      }
    } catch (e) {
      console.error('Failed to load data from localStorage', e);
    }
  }, []);

  // save on change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(jobs));
    } catch (e) {
      console.error('Failed to save to localStorage', e);
    }
  }, [jobs]);

  const addJob = (job) => dispatch({ type: 'add', payload: job });
  const updateJob = (job) => dispatch({ type: 'update', payload: job });
  const deleteJob = (id) => dispatch({ type: 'delete', payload: id });
  const replaceAll = (arr) => dispatch({ type: 'replace_all', payload: arr });

  return (
    <JobContext.Provider value={{ jobs, addJob, updateJob, deleteJob, replaceAll }}>
      {children}
    </JobContext.Provider>
  );
}

export function useJobs() {
  return useContext(JobContext);
}

// ---------------------- Components ----------------------
function Shell({ children }) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-white shadow-sm">
        <div className="max-w-4xl mx-auto p-4 flex items-center justify-between">
          <Link to="/" className="text-2xl font-semibold">JobTracker</Link>
          <nav className="space-x-2">
            <Link to="/" className="px-3 py-2 rounded hover:bg-slate-100">Dashboard</Link>
            <Link to="/add" className="px-3 py-2 rounded bg-indigo-600 text-white hover:bg-indigo-700">Add Job</Link>
          </nav>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4">{children}</main>

      <footer className="max-w-4xl mx-auto p-4 text-sm text-slate-600">
        <div className="flex flex-col sm:flex-row sm:justify-between gap-2">
          <div>Built with React + Tailwind • All data stored in localStorage</div>
          <small>Tip: export your data as .json to backup.</small>
        </div>
      </footer>
    </div>
  );
}

function Dashboard() {
  const { jobs, deleteJob } = useJobs();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');

  const filtered = jobs.filter((j) => {
    const matchesQuery = (j.company + ' ' + j.title + ' ' + (j.notes || '')).toLowerCase().includes(query.toLowerCase());
    const matchesFilter = filter === 'All' ? true : j.status === filter;
    return matchesQuery && matchesFilter;
  });

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
        <h1 className="text-xl font-semibold">Dashboard</h1>
        <div className="flex gap-2 items-center">
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" className="px-3 py-2 rounded border" />
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="px-3 py-2 rounded border">
            <option>All</option>
            <option>Applied</option>
            <option>Interviewing</option>
            <option>Offer</option>
            <option>Rejected</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white p-6 rounded shadow text-center">
          <p className="mb-2">No job applications yet.</p>
          <Link to="/add" className="inline-block px-4 py-2 bg-indigo-600 text-white rounded">Add your first job</Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {filtered.map((job) => (
            <li key={job.id} className="bg-white p-4 rounded shadow flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <Link to={`/job/${job.id}`} className="text-lg font-medium hover:underline">{job.title || '(No title)'}</Link>
                <div className="text-sm text-slate-600">{job.company}</div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-sm text-slate-700">{friendlyDate(job.appliedDate)}</div>
                <StatusPill status={job.status} />
                <div className="flex gap-2">
                  <Link to={`/job/${job.id}`} className="px-2 py-1 text-sm border rounded">View</Link>
                  <button onClick={() => { if (confirm('Delete this entry?')) deleteJob(job.id); }} className="px-2 py-1 text-sm border rounded text-red-600">Delete</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <ImportExport />
        <small className="text-slate-500">Total: {jobs.length} application{jobs.length !== 1 ? 's' : ''}</small>
      </div>
    </div>
  );
}

function StatusPill({ status }) {
  const base = 'px-3 py-1 rounded-full text-sm font-medium';
  let extra = 'bg-slate-100 text-slate-800';
  if (status === 'Applied') extra = 'bg-indigo-100 text-indigo-800';
  if (status === 'Interviewing') extra = 'bg-amber-100 text-amber-800';
  if (status === 'Offer') extra = 'bg-emerald-100 text-emerald-800';
  if (status === 'Rejected') extra = 'bg-rose-100 text-rose-800';
  return <span className={`${base} ${extra}`}>{status || 'Unknown'}</span>;
}

function AddJob() {
  const navigate = useNavigate();
  const { addJob } = useJobs();
  const [form, setForm] = useState({ company: '', title: '', status: 'Applied', appliedDate: formatDateInput(new Date()), notes: '' });

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((s) => ({ ...s, [name]: value }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    const toAdd = { ...form, id: uid(), createdAt: new Date().toISOString() };
    addJob(toAdd);
    navigate('/');
  }

  return (
    <div className="bg-white p-6 rounded shadow">
      <h2 className="text-lg font-semibold mb-4">Add Job Application</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium">Company</label>
          <input required name="company" value={form.company} onChange={handleChange} className="mt-1 block w-full px-3 py-2 border rounded" />
        </div>
        <div>
          <label className="block text-sm font-medium">Job Title</label>
          <input name="title" value={form.title} onChange={handleChange} className="mt-1 block w-full px-3 py-2 border rounded" />
        </div>
        <div className="sm:flex sm:gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium">Status</label>
            <select name="status" value={form.status} onChange={handleChange} className="mt-1 block w-full px-3 py-2 border rounded">
              <option>Applied</option>
              <option>Interviewing</option>
              <option>Offer</option>
              <option>Rejected</option>
            </select>
          </div>
          <div className="w-48">
            <label className="block text-sm font-medium">Applied Date</label>
            <input type="date" name="appliedDate" value={form.appliedDate} onChange={handleChange} className="mt-1 block w-full px-3 py-2 border rounded" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium">Notes</label>
          <textarea name="notes" value={form.notes} onChange={handleChange} className="mt-1 block w-full px-3 py-2 border rounded" rows={4} />
        </div>
        <div className="flex gap-2">
          <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded">Add Job</button>
          <Link to="/" className="px-4 py-2 border rounded">Cancel</Link>
        </div>
      </form>
    </div>
  );
}

function JobDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { jobs, updateJob, deleteJob } = useJobs();
  const job = jobs.find((j) => j.id === id);

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(null);

  useEffect(() => {
    if (job) setForm({ ...job });
  }, [job]);

  if (!job) return (
    <div className="bg-white p-6 rounded shadow text-center">
      <p>Job not found.</p>
      <div className="mt-3"><Link to="/" className="px-3 py-2 border rounded">Back to dashboard</Link></div>
    </div>
  );

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((s) => ({ ...s, [name]: value }));
  }

  function save() {
    updateJob(form);
    setEditing(false);
  }

  function handleDelete() {
    if (confirm('Delete this job? This cannot be undone.')) {
      deleteJob(job.id);
      navigate('/');
    }
  }

  return (
    <div className="bg-white p-6 rounded shadow">
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-xl font-semibold">{job.title || '(No title)'}</h2>
          <div className="text-slate-600">{job.company}</div>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setEditing(!editing)} className="px-3 py-1 border rounded">{editing ? 'Cancel' : 'Edit'}</button>
          <button onClick={handleDelete} className="px-3 py-1 border rounded text-red-600">Delete</button>
        </div>
      </div>

      {!editing ? (
        <div className="mt-4 space-y-3">
          <div><strong>Status:</strong> <StatusPill status={job.status} /></div>
          <div><strong>Applied:</strong> {friendlyDate(job.appliedDate)}</div>
          <div><strong>Notes:</strong>
            <div className="mt-2 p-3 bg-slate-50 rounded">{job.notes || <em className="text-slate-400">No notes</em>}</div>
          </div>
        </div>
      ) : (
        <div className="mt-4">
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium">Company</label>
              <input name="company" value={form.company} onChange={handleChange} className="mt-1 block w-full px-3 py-2 border rounded" />
            </div>
            <div>
              <label className="block text-sm font-medium">Job Title</label>
              <input name="title" value={form.title} onChange={handleChange} className="mt-1 block w-full px-3 py-2 border rounded" />
            </div>
            <div className="sm:flex sm:gap-4">
              <div className="flex-1">
                <label className="block text-sm font-medium">Status</label>
                <select name="status" value={form.status} onChange={handleChange} className="mt-1 block w-full px-3 py-2 border rounded">
                  <option>Applied</option>
                  <option>Interviewing</option>
                  <option>Offer</option>
                  <option>Rejected</option>
                </select>
              </div>
              <div className="w-48">
                <label className="block text-sm font-medium">Applied Date</label>
                <input type="date" name="appliedDate" value={formatDateInput(form.appliedDate)} onChange={(e) => handleChange({ target: { name: 'appliedDate', value: e.target.value } })} className="mt-1 block w-full px-3 py-2 border rounded" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium">Notes</label>
              <textarea name="notes" value={form.notes} onChange={handleChange} className="mt-1 block w-full px-3 py-2 border rounded" rows={4} />
            </div>
            <div className="flex gap-2">
              <button onClick={save} className="px-4 py-2 bg-indigo-600 text-white rounded">Save</button>
              <button onClick={() => setEditing(false)} className="px-4 py-2 border rounded">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ImportExport() {
  const { jobs, replaceAll } = useJobs();

  function exportJSON() {
    const data = JSON.stringify(jobs, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'job-applications.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function handleImport(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (!Array.isArray(parsed)) throw new Error('Invalid file format');
        // basic validation: ensure objects have id and company
        const cleaned = parsed.map((p) => ({ id: p.id || uid(), company: p.company || '', title: p.title || '', status: p.status || 'Applied', appliedDate: p.appliedDate || '', notes: p.notes || '', createdAt: p.createdAt || new Date().toISOString() }));
        if (!confirm(`This will replace all your current applications with the ${cleaned.length} applications from the file. Continue?`)) return;
        replaceAll(cleaned);
        alert('Import complete.');
      } catch (err) {
        alert('Failed to import: ' + err.message);
      }
    };
    reader.readAsText(file);
    // reset the input so same file can be re-used
    e.target.value = '';
  }

  return (
    <div className="flex gap-2 items-center">
      <button onClick={exportJSON} className="px-3 py-2 border rounded">Export JSON</button>
      <label className="px-3 py-2 border rounded cursor-pointer">
        Import
        <input type="file" accept="application/json" onChange={handleImport} className="hidden" />
      </label>
    </div>
  );
}

// ---------------------- App ----------------------
export default function App() {
  return (
    <BrowserRouter>
      <JobProvider>
        <Shell>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/add" element={<AddJob />} />
            <Route path="/job/:id" element={<JobDetails />} />
            <Route path="*" element={<Dashboard />} />
          </Routes>
        </Shell>
      </JobProvider>
    </BrowserRouter>
  );
}