import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import TaskList from './pages/TaskList';
import TaskDetail from './pages/TaskDetail';
import ApprovalQueue from './pages/ApprovalQueue';
import AuditLog from './pages/AuditLog';
import NewTask from './pages/NewTask';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<TaskList />} />
        <Route path="tasks" element={<TaskList />} />
        <Route path="tasks/new" element={<NewTask />} />
        <Route path="tasks/:id" element={<TaskDetail />} />
        <Route path="approvals" element={<ApprovalQueue />} />
        <Route path="logs" element={<AuditLog />} />
      </Route>
    </Routes>
  );
}
