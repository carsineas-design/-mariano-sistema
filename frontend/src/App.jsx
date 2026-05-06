import { Routes, Route, Link, NavLink } from 'react-router-dom';
import { Users, UserPlus, LayoutDashboard, MessageCircle, Wallet } from 'lucide-react';
import Dashboard from './pages/Dashboard.jsx';
import ClientsList from './pages/ClientsList.jsx';
import ClientDetail from './pages/ClientDetail.jsx';
import ClientForm from './pages/ClientForm.jsx';
import Recordatorios from './pages/Recordatorios.jsx';
import Contrato from './pages/Contrato.jsx';
import Cobranzas from './pages/Cobranzas.jsx';

export default function App() {
  return (
    <div className="min-h-full flex flex-col">
      <header className="bg-slate-900 text-white shadow">
        <div className="max-w-6xl mx-auto px-3 py-3">
          <nav className="flex gap-2 text-sm justify-center sm:justify-start">
            <NavItem to="/" icon={<LayoutDashboard size={16} />} label="Dashboard" end
              color="bg-blue-600 hover:bg-blue-500" active="bg-blue-500 ring-2 ring-blue-300" />
            <NavItem to="/clientes" icon={<Users size={16} />} label="Clientes"
              color="bg-emerald-600 hover:bg-emerald-500" active="bg-emerald-500 ring-2 ring-emerald-300" />
            <NavItem to="/cobranzas" icon={<Wallet size={16} />} label="Cobranzas"
              color="bg-amber-600 hover:bg-amber-500" active="bg-amber-500 ring-2 ring-amber-300" />
          </nav>
        </div>
      </header>
      <main className="flex-1">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/clientes" element={<ClientsList />} />
            <Route path="/clientes/nuevo" element={<ClientForm />} />
            <Route path="/clientes/:id" element={<ClientDetail />} />
            <Route path="/clientes/:id/editar" element={<ClientForm editMode />} />
            <Route path="/clientes/:id/contrato" element={<Contrato />} />
            <Route path="/recordatorios" element={<Recordatorios />} />
            <Route path="/cobranzas" element={<Cobranzas />} />
          </Routes>
        </div>
      </main>
      <footer className="text-xs text-center text-slate-500 py-4">
        Sistema de gestion de clientes y cuotas
      </footer>
    </div>
  );
}

function NavItem({ to, icon, label, end, color, active }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `flex items-center gap-1.5 px-3 py-2 rounded-md transition-all font-medium ${
          isActive ? active : color
        }`
      }
    >
      {icon}
      {label}
    </NavLink>
  );
}
