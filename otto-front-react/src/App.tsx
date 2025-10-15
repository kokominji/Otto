import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import HomePage from './pages/HomePage';
import AuthPage from './pages/AuthPage';
import ProjectsPage from './pages/ProjectsPage';
import NewProjectPage from './pages/NewProjectPage';
import ProjectPipelinesPage from './pages/ProjectPipelinesPage';
import PipelineDetailPage from './pages/PipelineDetailPage';
import ProjectLogsPage from './pages/ProjectLogsPage';

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/projects/new" element={<NewProjectPage />} />
        <Route path="/projects/:project_id/pipelines" element={<ProjectPipelinesPage />} />
        <Route path="/projects/:project_id/pipelines/:pipeline_id" element={<PipelineDetailPage />} />
        <Route path="/projects/:project_id/logs" element={<ProjectLogsPage />} />
      </Routes>
    </Layout>
  );
}

export default App;
