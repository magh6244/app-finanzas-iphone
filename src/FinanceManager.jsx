import React, { useState, useEffect, useMemo } from 'react';
import { 
  PieChart, 
  Wallet, 
  TrendingUp, 
  PiggyBank, 
  ArrowUpCircle, 
  ArrowDownCircle, 
  Trash2, 
  Edit2, 
  Plus, 
  X,
  Calendar,
  DollarSign,
  Activity,
  Target,
  Download,
  Share,
  HardDrive, // Icono para indicar almacenamiento local
  ShieldCheck
} from 'lucide-react';

// --- Constantes ---
const INCOME_SOURCES = ['Sueldos', 'Comisiones', 'Negocio', 'Inversiones', 'Otros'];
const EXPENSE_CATEGORIES = [
  'Vivienda', 'Alimentos', 'Transporte', 'Gasolina', 'Servicios', 
  'Educación', 'Salud', 'Vestimenta', 'Pensión', 'Deudas', 
  'Entretenimiento', 'Streaming', 'Otros'
];
const INVESTMENT_TERMS = ['Corto Plazo', 'Mediano Plazo', 'Largo Plazo'];

// --- Hook Personalizado para Persistencia Local ---
const useLocalStorage = (key, initialValue) => {
  // Estado inicial diferido: intenta leer de localStorage primero
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.error(error);
      return initialValue;
    }
  });

  // Función setter que actualiza estado y localStorage
  const setValue = (value) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      window.localStorage.setItem(key, JSON.stringify(valueToStore));
    } catch (error) {
      console.error(error);
    }
  };

  return [storedValue, setValue];
};

// --- Componentes Auxiliares ---
const Card = ({ children, className = "" }) => (
  <div className={`bg-white rounded-2xl shadow-sm border border-slate-100 p-5 ${className}`}>
    {children}
  </div>
);

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(amount);
};

// --- Componente Principal ---
export default function FinanceManager() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [showInstallModal, setShowInstallModal] = useState(false);
  
  // --- GESTIÓN DE DATOS LOCALES ---
  // Ahora usamos el hook personalizado en lugar de estados simples o Firebase
  const [transactions, setTransactions] = useLocalStorage('fm_transactions', []);
  const [investments, setInvestments] = useLocalStorage('fm_investments', []);
  const [goals, setGoals] = useLocalStorage('fm_goals', []);

  // Estados de Formularios (Temporales, no necesitan persistencia)
  const [transForm, setTransForm] = useState({ id: null, type: 'expense', amount: '', category: '', date: new Date().toISOString().split('T')[0], description: '' });
  const [investForm, setInvestForm] = useState({ id: null, name: '', amount: '', term: 'Corto Plazo', rate: '', date: new Date().toISOString().split('T')[0] });
  const [goalForm, setGoalForm] = useState({ id: null, name: '', target: '', initial: '' });
  const [fundMovement, setFundMovement] = useState({ goalId: null, type: 'deposit', amount: '', date: new Date().toISOString().split('T')[0] });

  // --- Lógica de Negocio (Cálculos) ---
  const summary = useMemo(() => {
    const income = transactions.filter(t => t.type === 'income').reduce((acc, curr) => acc + Number(curr.amount), 0);
    const expenses = transactions.filter(t => t.type === 'expense').reduce((acc, curr) => acc + Number(curr.amount), 0);
    const invested = investments.reduce((acc, curr) => acc + Number(curr.amount), 0);
    const saved = goals.reduce((acc, curr) => acc + Number(curr.current), 0);
    
    return {
      income,
      expenses,
      balance: income - expenses,
      invested,
      saved,
      netWorth: (income - expenses) + invested + saved
    };
  }, [transactions, investments, goals]);

  const expensesByCategory = useMemo(() => {
    const grouped = {};
    transactions.filter(t => t.type === 'expense').forEach(t => {
      grouped[t.category] = (grouped[t.category] || 0) + Number(t.amount);
    });
    return Object.entries(grouped).sort((a, b) => b[1] - a[1]);
  }, [transactions]);

  // --- Handlers (CRUD Local) ---

  const handleTransSubmit = (e) => {
    e.preventDefault();
    const data = {
      ...transForm,
      amount: Number(transForm.amount),
      // Si es nuevo, generamos ID. Si existe, mantenemos el ID.
      id: transForm.id || Date.now(), 
    };

    if (transForm.id) {
      setTransactions(transactions.map(t => t.id === transForm.id ? data : t));
    } else {
      setTransactions([...transactions, data]);
    }
    setTransForm({ id: null, type: 'expense', amount: '', category: '', date: new Date().toISOString().split('T')[0], description: '' });
  };

  const deleteTransaction = (id) => {
    if(window.confirm('¿Eliminar este movimiento de tu dispositivo?')) {
      setTransactions(transactions.filter(t => t.id !== id));
    }
  };

  const handleInvestSubmit = (e) => {
    e.preventDefault();
    const data = {
      ...investForm,
      amount: Number(investForm.amount),
      rate: Number(investForm.rate),
      id: investForm.id || Date.now()
    };

    if (investForm.id) {
      setInvestments(investments.map(i => i.id === investForm.id ? data : i));
    } else {
      setInvestments([...investments, data]);
    }
    setInvestForm({ id: null, name: '', amount: '', term: 'Corto Plazo', rate: '', date: new Date().toISOString().split('T')[0] });
  };

  const deleteInvestment = (id) => {
    if(window.confirm('¿Borrar inversión?')) {
      setInvestments(investments.filter(i => i.id !== id));
    }
  };

  const handleGoalSubmit = (e) => {
    e.preventDefault();
    const initialAmount = Number(goalForm.initial || 0);
    const newGoal = {
      id: Date.now(),
      name: goalForm.name,
      target: Number(goalForm.target),
      current: initialAmount,
      history: initialAmount > 0 ? [{ 
        id: Date.now(), 
        type: 'deposit', 
        amount: initialAmount, 
        date: new Date().toISOString().split('T')[0], 
        note: 'Apertura' 
      }] : []
    };
    setGoals([...goals, newGoal]);
    setGoalForm({ id: null, name: '', target: '', initial: '' });
  };

  const handleFundMovement = (e) => {
    e.preventDefault();
    const amount = Number(fundMovement.amount);
    if (amount <= 0) return;

    setGoals(goals.map(g => {
      if (g.id === fundMovement.goalId) {
        const newCurrent = fundMovement.type === 'deposit' ? g.current + amount : g.current - amount;
        const newHistory = [...g.history, { 
          id: Date.now(), 
          type: fundMovement.type, 
          amount, 
          date: fundMovement.date,
          note: fundMovement.type === 'deposit' ? 'Aportación' : 'Retiro' 
        }];
        return { ...g, current: newCurrent, history: newHistory };
      }
      return g;
    }));
    setFundMovement({ ...fundMovement, amount: '' });
  };

  // --- Modals ---
  const renderInstallModal = () => (
    <div className="fixed inset-0 z-[100] flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
       <div className="bg-white w-full md:w-[400px] md:rounded-3xl rounded-t-3xl p-8 pb-10 shadow-2xl relative slide-up">
          <button onClick={() => setShowInstallModal(false)} className="absolute top-4 right-4 p-2 bg-slate-100 rounded-full text-slate-500 hover:text-slate-900">
            <X size={20} />
          </button>
          
          <div className="text-center">
            <div className="w-20 h-20 bg-gradient-to-tr from-slate-700 to-slate-900 rounded-2xl mx-auto flex items-center justify-center mb-6 shadow-lg shadow-slate-300">
               <ShieldCheck className="w-10 h-10 text-white" />
            </div>
            <h3 className="text-2xl font-bold text-slate-900 mb-2">Modo Privado</h3>
            <p className="text-slate-500 text-sm mb-4 leading-relaxed">
              Esta app está configurada para funcionar <strong>sin internet</strong>. Todos los datos se guardan exclusivamente en este dispositivo.
            </p>
            <div className="bg-blue-50 p-3 rounded-lg mb-6 text-xs text-blue-700 font-medium">
               Para instalarla como App Nativa:
            </div>
            
            <div className="space-y-4 text-left">
              <div className="flex items-start gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                 <div className="bg-white p-2 rounded-lg shadow-sm">
                   <Share className="text-blue-500 w-6 h-6" />
                 </div>
                 <div>
                    <p className="font-bold text-slate-800 text-sm">1. Toca 'Compartir'</p>
                    <p className="text-xs text-slate-500">En la barra inferior de Safari.</p>
                 </div>
              </div>
              <div className="flex items-start gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                 <div className="bg-white p-2 rounded-lg shadow-sm">
                   <Plus className="text-slate-800 w-6 h-6" />
                 </div>
                 <div>
                    <p className="font-bold text-slate-800 text-sm">2. 'Agregar a Inicio'</p>
                    <p className="text-xs text-slate-500">Esto creará el icono de la App.</p>
                 </div>
              </div>
            </div>
            <button onClick={() => setShowInstallModal(false)} className="mt-8 w-full py-4 bg-slate-900 text-white rounded-2xl font-bold text-lg active:scale-95 transition-transform">
              Entendido
            </button>
          </div>
       </div>
    </div>
  );

  // --- Vistas ---

  const renderDashboard = () => (
    <div className="space-y-4 animate-fade-in pb-24">
      {/* Indicador de Estado Local */}
      <div className="flex items-center justify-between text-[10px] text-slate-400 px-1 uppercase tracking-wider font-semibold">
        <span className="flex items-center gap-1.5">
          <HardDrive className="w-3 h-3 text-emerald-500" />
          Almacenamiento Local (iPhone)
        </span>
        <span className="text-slate-300">Offline Ready</span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Card className="bg-slate-900 text-white border-none col-span-2 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500 rounded-full blur-3xl opacity-20 -mr-10 -mt-10"></div>
          <p className="text-slate-400 text-xs font-medium uppercase tracking-wider mb-1">Patrimonio Neto</p>
          <h2 className="text-4xl font-bold tracking-tight">{formatCurrency(summary.netWorth)}</h2>
          <div className="mt-4 flex gap-4 text-sm">
             <div>
                <p className="text-slate-400 text-[10px] uppercase">Activos (Inv+Ahorro)</p>
                <p className="text-indigo-300 font-semibold">{formatCurrency(summary.invested + summary.saved)}</p>
             </div>
             <div>
                <p className="text-slate-400 text-[10px] uppercase">Flujo Mensual</p>
                <p className={`${summary.balance >= 0 ? 'text-green-400' : 'text-red-400'} font-semibold`}>
                  {summary.balance > 0 ? '+' : ''}{formatCurrency(summary.balance)}
                </p>
             </div>
          </div>
        </Card>

        <Card className="bg-green-50 border-green-100 p-4">
          <div className="flex flex-col h-full justify-between">
            <ArrowUpCircle className="text-green-600 w-6 h-6 mb-2" />
            <div>
              <p className="text-xs text-green-700 font-medium">Ingresos</p>
              <p className="text-lg font-bold text-green-900">{formatCurrency(summary.income)}</p>
            </div>
          </div>
        </Card>
        <Card className="bg-red-50 border-red-100 p-4">
          <div className="flex flex-col h-full justify-between">
            <ArrowDownCircle className="text-red-600 w-6 h-6 mb-2" />
            <div>
              <p className="text-xs text-red-700 font-medium">Egresos</p>
              <p className="text-lg font-bold text-red-900">{formatCurrency(summary.expenses)}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Breakdown Gastos */}
      <Card>
        <h3 className="text-base font-bold text-slate-800 mb-4 flex items-center">
          <PieChart className="w-5 h-5 mr-2 text-indigo-500" /> Gastos por Categoría
        </h3>
        <div className="space-y-4">
          {expensesByCategory.length === 0 ? (
            <div className="text-center py-6">
               <div className="bg-slate-50 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-2">
                 <DollarSign className="text-slate-300" />
               </div>
               <p className="text-slate-400 text-sm">Sin gastos registrados</p>
            </div>
          ) : (
            expensesByCategory.map(([cat, amount]) => {
              const percentage = Math.round((amount / summary.expenses) * 100);
              return (
                <div key={cat} className="group">
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="font-medium text-slate-700">{cat}</span>
                    <span className="text-slate-500">{formatCurrency(amount)} ({percentage}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2">
                    <div 
                      className="bg-indigo-500 h-2 rounded-full transition-all duration-500 group-hover:bg-indigo-600" 
                      style={{ width: `${percentage}%` }}
                    ></div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </Card>
    </div>
  );

  const renderTransactions = () => (
    <div className="space-y-6 animate-fade-in pb-24">
      {/* Formulario Compacto */}
      <Card className="bg-slate-50 border-slate-200">
        <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center uppercase tracking-wide">
          {transForm.id ? 'Editar' : 'Nuevo Movimiento'}
        </h3>
        <form onSubmit={handleTransSubmit} className="space-y-3">
          <div className="flex bg-white rounded-lg p-1 shadow-sm border border-slate-200">
            <button 
              type="button"
              className={`flex-1 py-2 text-xs font-bold rounded-md transition-all ${transForm.type === 'income' ? 'bg-green-50 text-green-700' : 'text-slate-400 hover:text-slate-600'}`}
              onClick={() => setTransForm({...transForm, type: 'income', category: INCOME_SOURCES[0]})}
            >INGRESO</button>
            <div className="w-px bg-slate-200 my-1"></div>
            <button 
              type="button"
              className={`flex-1 py-2 text-xs font-bold rounded-md transition-all ${transForm.type === 'expense' ? 'bg-red-50 text-red-700' : 'text-slate-400 hover:text-slate-600'}`}
              onClick={() => setTransForm({...transForm, type: 'expense', category: EXPENSE_CATEGORIES[0]})}
            >EGRESO</button>
          </div>

          <div className="grid grid-cols-2 gap-3">
             <div className="col-span-1">
                <input 
                  type="number" 
                  required
                  placeholder="$ 0.00"
                  className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-lg font-bold text-slate-800 placeholder:text-slate-300"
                  value={transForm.amount}
                  onChange={e => setTransForm({...transForm, amount: e.target.value})}
                />
             </div>
             <div className="col-span-1">
                <input 
                  type="date" 
                  required
                  className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm text-slate-600"
                  value={transForm.date}
                  onChange={e => setTransForm({...transForm, date: e.target.value})}
                />
             </div>
          </div>

          <select 
            className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm text-slate-700 appearance-none"
            value={transForm.category}
            onChange={e => setTransForm({...transForm, category: e.target.value})}
          >
            {transForm.type === 'income' 
              ? INCOME_SOURCES.map(s => <option key={s} value={s}>{s}</option>)
              : EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)
            }
          </select>

          <input 
            type="text" 
            className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
            placeholder="Descripción (Opcional)"
            value={transForm.description}
            onChange={e => setTransForm({...transForm, description: e.target.value})}
          />

          <button type="submit" className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold text-sm active:scale-95 transition-transform">
            {transForm.id ? 'Actualizar' : 'Guardar Movimiento'}
          </button>
        </form>
      </Card>

      {/* Lista Estilo iOS */}
      <div>
        <h3 className="text-sm font-bold text-slate-400 mb-3 ml-1 uppercase">Historial</h3>
        <div className="space-y-3">
          {transactions.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-2xl border border-dashed border-slate-200">
               <p className="text-slate-400 text-sm">Sin movimientos</p>
            </div>
          ) : (
            transactions.sort((a,b) => new Date(b.date) - new Date(a.date)).map(t => (
              <div key={t.id} onClick={() => setTransForm(t)} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm active:scale-[0.98] transition-transform flex justify-between items-center cursor-pointer">
                <div className="flex items-center gap-3">
                   <div className={`w-10 h-10 rounded-full flex items-center justify-center ${t.type === 'income' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                      {t.type === 'income' ? <ArrowUpCircle size={20}/> : <DollarSign size={20}/>}
                   </div>
                   <div>
                     <p className="font-bold text-slate-800 text-sm">{t.category}</p>
                     <p className="text-xs text-slate-400">{t.date} • {t.description}</p>
                   </div>
                </div>
                <div className="text-right">
                   <p className={`font-bold text-sm ${t.type === 'income' ? 'text-green-600' : 'text-slate-900'}`}>
                     {t.type === 'income' ? '+' : '-'}{formatCurrency(t.amount)}
                   </p>
                   <button onClick={(e) => { e.stopPropagation(); deleteTransaction(t.id); }} className="text-xs text-red-400 mt-1 px-2 py-1 bg-red-50 rounded-md">
                     Eliminar
                   </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );

  const renderInvestments = () => (
    <div className="space-y-4 animate-fade-in pb-24">
      {/* Resumen Inversiones */}
      <Card className="bg-gradient-to-br from-indigo-600 to-purple-800 text-white border-none p-6">
         <div className="flex justify-between items-start">
           <div>
             <p className="text-indigo-200 text-xs font-medium uppercase tracking-wider mb-1">Portafolio Total</p>
             <h2 className="text-3xl font-bold">{formatCurrency(summary.invested)}</h2>
           </div>
           <div className="bg-white/10 p-2 rounded-lg backdrop-blur-sm">
             <TrendingUp className="text-white w-6 h-6" />
           </div>
         </div>
         <div className="mt-4 pt-4 border-t border-white/10">
            <p className="text-xs text-indigo-200">Retorno Anual Estimado</p>
            <p className="text-xl font-bold text-green-300">
               +{formatCurrency(investments.reduce((acc, curr) => acc + (curr.amount * (curr.rate/100)), 0))}
            </p>
         </div>
      </Card>

      {/* Formulario Inversión */}
      <Card>
          <h3 className="text-sm font-bold text-slate-800 mb-3 uppercase">Registrar Inversión</h3>
          <form onSubmit={handleInvestSubmit} className="space-y-3">
            <input 
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
              placeholder="Nombre (Ej. CETES)"
              value={investForm.name}
              required
              onChange={e => setInvestForm({...investForm, name: e.target.value})}
            />
            <div className="grid grid-cols-2 gap-3">
               <input 
                type="number"
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm"
                placeholder="Monto ($)"
                value={investForm.amount}
                required
                onChange={e => setInvestForm({...investForm, amount: e.target.value})}
              />
              <input 
                type="number" 
                step="0.01"
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm"
                placeholder="Tasa %"
                value={investForm.rate}
                required
                onChange={e => setInvestForm({...investForm, rate: e.target.value})}
              />
            </div>
            <select 
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm"
              value={investForm.term}
              onChange={e => setInvestForm({...investForm, term: e.target.value})}
            >
              {INVESTMENT_TERMS.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            <button className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold text-sm">Agregar</button>
          </form>
      </Card>

      <div className="space-y-3">
        {investments.map(inv => (
           <div key={inv.id} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm relative">
             <button onClick={() => deleteInvestment(inv.id)} className="absolute top-4 right-4 text-slate-300 hover:text-red-500"><X size={18}/></button>
             <div className="flex gap-3 items-center mb-3">
               <div className="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold text-xs">
                  {inv.rate}%
               </div>
               <div>
                 <h4 className="font-bold text-slate-800 text-sm">{inv.name}</h4>
                 <p className="text-xs text-slate-500">{inv.term}</p>
               </div>
             </div>
             <div className="flex justify-between items-end border-t border-slate-50 pt-3">
                <div>
                   <p className="text-xs text-slate-400">Capital</p>
                   <p className="text-sm font-bold text-slate-700">{formatCurrency(inv.amount)}</p>
                </div>
                <div className="text-right">
                   <p className="text-xs text-slate-400">Ganancia/Año</p>
                   <p className="text-sm font-bold text-green-600">+{formatCurrency(inv.amount * (inv.rate/100))}</p>
                </div>
             </div>
           </div>
        ))}
      </div>
    </div>
  );

  const renderGoals = () => (
    <div className="space-y-6 animate-fade-in pb-24">
      {/* Crear Nueva Caja */}
      <Card className={`${document.getElementById('goalFormContent')?.classList.contains('hidden') ? 'bg-pink-50 border-pink-100' : 'bg-white'}`}>
        <div className="flex justify-between items-center cursor-pointer" onClick={() => document.getElementById('goalFormContent').classList.toggle('hidden')}>
           <h3 className="text-sm font-bold text-pink-700 flex items-center uppercase">
            <Plus className="w-4 h-4 mr-2" /> Nueva Meta de Ahorro
          </h3>
        </div>
        <div id="goalFormContent" className="hidden mt-4">
          <form onSubmit={handleGoalSubmit} className="space-y-3">
            <input required className="w-full px-3 py-2.5 bg-slate-50 rounded-xl border-none text-sm" placeholder="Nombre (Ej. Viaje)" value={goalForm.name} onChange={e => setGoalForm({...goalForm, name: e.target.value})} />
            <div className="flex gap-3">
              <input type="number" required className="flex-1 px-3 py-2.5 bg-slate-50 rounded-xl border-none text-sm" placeholder="Meta ($)" value={goalForm.target} onChange={e => setGoalForm({...goalForm, target: e.target.value})} />
              <input type="number" className="flex-1 px-3 py-2.5 bg-slate-50 rounded-xl border-none text-sm" placeholder="Inicio ($)" value={goalForm.initial} onChange={e => setGoalForm({...goalForm, initial: e.target.value})} />
            </div>
            <button className="w-full bg-pink-500 hover:bg-pink-600 text-white py-3 rounded-xl font-bold text-sm">Crear Meta</button>
          </form>
        </div>
      </Card>

      <div className="space-y-4">
        {goals.map(goal => {
           const percent = Math.min(100, Math.round((goal.current / goal.target) * 100));
           const isSelected = fundMovement.goalId === goal.id;

           return (
             <div key={goal.id} className={`bg-white rounded-3xl p-5 shadow-sm border border-slate-100 transition-all ${isSelected ? 'ring-2 ring-pink-400' : ''}`}>
               <div className="flex justify-between items-center mb-3">
                 <h4 className="font-bold text-lg text-slate-800">{goal.name}</h4>
                 <div className="bg-slate-100 px-3 py-1 rounded-full text-xs font-bold text-slate-600">{percent}%</div>
               </div>
               
               <div className="mb-4">
                 <div className="flex justify-between text-xs text-slate-400 mb-2">
                   <span className="text-slate-800 font-semibold">{formatCurrency(goal.current)}</span>
                   <span>de {formatCurrency(goal.target)}</span>
                 </div>
                 <div className="w-full bg-slate-100 rounded-full h-4 overflow-hidden">
                   <div className="bg-gradient-to-r from-pink-400 to-rose-500 h-4 rounded-full transition-all duration-700" style={{width: `${percent}%`}}></div>
                 </div>
               </div>

               {/* Controles de Movimiento */}
               <div className="grid grid-cols-2 gap-2">
                  <button 
                    onClick={() => setFundMovement({...fundMovement, goalId: goal.id, type: 'deposit'})}
                    className={`py-2 text-xs font-bold rounded-xl border ${fundMovement.goalId === goal.id && fundMovement.type === 'deposit' ? 'bg-green-50 border-green-200 text-green-700' : 'bg-slate-50 border-slate-100 text-slate-500'}`}
                  >+ Ingresar</button>
                  <button 
                    onClick={() => setFundMovement({...fundMovement, goalId: goal.id, type: 'withdraw'})}
                    className={`py-2 text-xs font-bold rounded-xl border ${fundMovement.goalId === goal.id && fundMovement.type === 'withdraw' ? 'bg-red-50 border-red-200 text-red-700' : 'bg-slate-50 border-slate-100 text-slate-500'}`}
                  >- Retirar</button>
               </div>
               
               {fundMovement.goalId === goal.id && (
                 <form onSubmit={handleFundMovement} className="mt-3 flex gap-2 animate-fade-in">
                    <input type="number" required placeholder="$" className="w-1/2 px-3 py-2 bg-slate-50 rounded-lg text-sm outline-none" value={fundMovement.amount} onChange={e => setFundMovement({...fundMovement, amount: e.target.value})} />
                    <button className="w-1/2 bg-slate-800 text-white rounded-lg text-xs font-bold">Confirmar</button>
                 </form>
               )}
             </div>
           );
        })}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      
      {/* 1. TOP HEADER con SAFE AREA */}
      <div className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-100 pt-safe-top">
        <div className="flex justify-between items-center px-5 py-4">
           <div className="flex items-center gap-2">
             <div className="bg-indigo-600 p-2 rounded-xl">
               <Wallet className="text-white w-5 h-5"/> 
             </div>
             <span className="font-bold text-lg text-slate-900 tracking-tight">Gestor Pro</span>
           </div>
           <button 
              onClick={() => setShowInstallModal(true)}
              className="bg-slate-100 hover:bg-slate-200 text-slate-600 p-2 rounded-full transition-colors"
           >
              <Download size={20} />
           </button>
        </div>
      </div>

      {/* 2. CONTENIDO SCROLLABLE con PADDING INFERIOR */}
      <div className="px-5 pt-6 mx-auto max-w-2xl">
        {activeTab === 'dashboard' && renderDashboard()}
        {activeTab === 'transactions' && renderTransactions()}
        {activeTab === 'investments' && renderInvestments()}
        {activeTab === 'goals' && renderGoals()}
      </div>

      {/* 3. BOTTOM TAB BAR NATIVA DE IOS (Fixed) */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 pb-safe-bottom z-40 shadow-[0_-5px_20px_-5px_rgba(0,0,0,0.1)]">
        <div className="flex justify-around items-center px-2 pt-2 h-16 max-w-2xl mx-auto">
          {[
            { id: 'dashboard', label: 'Inicio', icon: Activity },
            { id: 'transactions', label: 'Movimientos', icon: DollarSign },
            { id: 'investments', label: 'Inversión', icon: TrendingUp },
            { id: 'goals', label: 'Metas', icon: Target },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center justify-center w-full h-full space-y-1
                ${activeTab === tab.id ? 'text-indigo-600' : 'text-slate-400'}`}
            >
              <div className={`p-1 rounded-full transition-all ${activeTab === tab.id ? 'bg-indigo-50 transform scale-110' : ''}`}>
                 <tab.icon className="w-6 h-6" strokeWidth={activeTab === tab.id ? 2.5 : 2} />
              </div>
              <span className="text-[10px] font-medium">{tab.label}</span>
            </button>
          ))}
        </div>
      </div>
      
      {showInstallModal && renderInstallModal()}

      {/* ESTILOS ESPECÍFICOS PARA IOS */}
      <style>{`
        /* Áreas Seguras del iPhone */
        .pt-safe-top { padding-top: max(env(safe-area-inset-top), 20px); }
        .pb-safe-bottom { padding-bottom: max(env(safe-area-inset-bottom), 20px); }
        
        /* Animaciones suaves */
        .animate-fade-in { animation: fadeIn 0.4s ease-out forwards; }
        .slide-up { animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        
        @keyframes fadeIn {
          from { opacity: 0; } to { opacity: 1; }
        }
        @keyframes slideUp {
          from { transform: translateY(100%); } to { transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}