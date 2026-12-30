import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { SiteProvider } from './context/SiteContext';
import Layout from './components/Layout';
import HomePage from './pages/public/HomePage';
import ProfilPage from './pages/public/ProfilPage';
import PemerintahanPage from './pages/public/PemerintahanPage';
import LembagaPage from './pages/public/LembagaPage';
import DataPekonPage from './pages/public/DataPekonPage';
import BeritaPage from './pages/public/BeritaPage';
import BeritaDetailPage from './pages/public/BeritaDetailPage';
import ApbpPage from './pages/public/ApbpPage';
import RegulasiPage from './pages/public/RegulasiPage';
import PetaWisataPage from './pages/public/PetaWisataPage';
import LayananPage from './pages/public/LayananPage';
import { GaleriPage, LapakPage } from './pages/public/LapakGaleriPage';

import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminLayout from './pages/admin/AdminLayout';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';
import AdminBeritaPage from './pages/admin/AdminBeritaPage';
import AdminPemerintahanPage from './pages/admin/AdminPemerintahanPage';
import AdminDataPage from './pages/admin/AdminDataPage';
import AdminPendudukPage from './pages/admin/AdminPendudukPage';
import { AdminApbpPage, AdminRegulasiPage } from './pages/admin/AdminApbpRegulasiPage';
import { AdminGaleriPage, AdminPotensiPage } from './pages/admin/AdminPotensiGaleriPage';
import { AdminAkunPage, AdminLayananPage } from './pages/admin/AdminLayananAkunPage';

export default function App() {
  return (
    <SiteProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route element={<Layout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/profil" element={<ProfilPage />} />
            <Route path="/pemerintahan" element={<PemerintahanPage />} />
            <Route path="/lembaga" element={<LembagaPage />} />
            <Route path="/data-pekon" element={<DataPekonPage />} />
            <Route path="/berita" element={<BeritaPage />} />
            <Route path="/berita/:slug" element={<BeritaDetailPage />} />
            <Route path="/apbp" element={<ApbpPage />} />
            <Route path="/regulasi" element={<RegulasiPage />} />
            <Route path="/peta-wisata" element={<PetaWisataPage />} />
            <Route path="/layanan" element={<LayananPage />} />
            <Route path="/lapak" element={<LapakPage />} />
            <Route path="/galeri" element={<GaleriPage />} />
          </Route>

          {/* Admin Auth & Dashboard Routes */}
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="pengaturan" element={<AdminSettingsPage />} />
            <Route path="berita" element={<AdminBeritaPage />} />
            <Route path="pemerintahan" element={<AdminPemerintahanPage />} />
            <Route path="penduduk" element={<AdminPendudukPage />} />
            <Route path="data" element={<AdminDataPage />} />
            <Route path="apbp" element={<AdminApbpPage />} />
            <Route path="regulasi" element={<AdminRegulasiPage />} />
            <Route path="potensi" element={<AdminPotensiPage />} />
            <Route path="galeri" element={<AdminGaleriPage />} />
            <Route path="layanan" element={<AdminLayananPage />} />
            <Route path="akun" element={<AdminAkunPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </SiteProvider>
  );
}
