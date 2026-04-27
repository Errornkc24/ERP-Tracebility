import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import SearchPage from './pages/SearchPage';
import ModuleExplorer from './pages/ModuleExplorer';
import ModuleRecords from './pages/ModuleRecords';
import RecordDetail from './pages/RecordDetail';
import ActorProfile from './pages/ActorProfile';
import QueryBuilder from './pages/QueryBuilder';

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30000, retry: 1 } },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/modules/:process" element={<ModuleExplorer />} />
            <Route path="/modules/:process/:moduleType" element={<ModuleRecords />} />
            <Route path="/records/:id" element={<RecordDetail />} />
            <Route path="/actors/:userId" element={<ActorProfile />} />
            <Route path="/query" element={<QueryBuilder />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
