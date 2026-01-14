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
  HardDrive,
  ShieldCheck,
  AlertTriangle,
  Upload,
  Settings,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Banknote,
  LogOut,
  Landmark,
  RefreshCw,
  Lock,
  User,
  KeyRound
} from 'lucide-react';

// --- Constantes ---
const INCOME_SOURCES = ['Sueldos', 'Comisiones', 'Negocio', 'Inversiones', 'Otros'];
const EXPENSE_CATEGORIES = [
  'Vivienda', 'Alimentos', 'Transporte', 'Gasolina', 'Servicios', 
  'Educación', 'Salud', 'Vestimenta', 'Pensión Alimenticia', 'Pago de TC', 'Deudas', 
  'Entretenimiento', 'Streaming', 'Ahorro', 'Inversión', 'Otros'
];
const STATIC_PAYMENT_METHODS = ['Efectivo', 'Tarjeta Nómina', 'Transferencia', 'Otro'];
const INVESTMENT_TERMS = ['Corto Plazo', 'Mediano Plazo', 'Largo Plazo'];

// --- Hook Personalizado para Persistencia Local ---
const useLocalStorage = (key, initialValue) => {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.error(error);
      return initialValue;
    }
  });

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

const MiniPieChart = ({ income, expenses }) => {
  const total = income + expenses;
  if (total === 0) return <div className="w-20 h-20 rounded-full bg-slate-800 border-4 border-slate-700"></div>;
  const incomeDeg = Math.round((income / total) * 360);
  
  return (
    <div className="relative w-24 h-24 flex items-center justify-center">
      <div 
        className="absolute inset-0 rounded-full"
        style={{ background: `conic-gradient(#4ade80 0deg ${incomeDeg}deg, #f87171 ${incomeDeg}deg 360deg)` }}
      ></div>
      <div className="absolute inset-2 bg-slate-900 rounded-full flex items-center justify-center flex-col z-10">
         <span className="text-[10px] text-slate-400 font-bold uppercase">Margen</span>
         <span className={`text-xs font-bold ${income >= expenses ? 'text-green-400' : 'text-red-400'}`}>
           {Math.round(((income - expenses) / (income || 1)) * 100)}%
         </span>
      </div>
    </div>
  );
};

// --- Componente Principal ---
export default function FinanceManager() {
  // --- AUTENTICACIÓN ---
  const [userProfile, setUserProfile] = useLocalStorage('fm_user_profile', null); 
  const [sessionActive, setSessionActive] = useState(false);
  
  const [authForm, setAuthForm] = useState({ name: '', pin: '', confirmPin: '' });
  const [loginPin, setLoginPin] = useState('');
  const [authError, setAuthError] = useState('');

  // --- ESTADOS DE LA APP PRINCIPAL ---
  const [activeTab, setActiveTab] = useState('dashboard');
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  
  const [currentMonth, setCurrentMonth] = useState(new Date().toISOString().slice(0, 7));

  // --- GESTIÓN DE DATOS LOCALES ---
  const [transactions, setTransactions] = useLocalStorage('fm_transactions', []);
  const [investments, setInvestments] = useLocalStorage('fm_investments', []);
  const [goals, setGoals] = useLocalStorage('fm_goals', []);
  const [budgets, setBudgets] = useLocalStorage('fm_budgets', {}); 
  const [creditCards, setCreditCards] = useLocalStorage('fm_credit_cards', []);

  // Estados de Formularios
  const [transForm, setTransForm] = useState({ 
    id: null, type: 'expense', amount: '', category: '', 
    paymentMethod: 'Tarjeta Nómina', 
    targetCardId: '', 
    date: new Date().toISOString().split('T')[0], description: '' 
  });
  
  const [investForm, setInvestForm] = useState({ 
    id: null, name: '', amount: '', term: 'Corto Plazo', rate: '', 
    date: new Date().toISOString().split('T')[0], 
    sourceAccount: 'Tarjeta Nómina' 
  });

  const [goalForm, setGoalForm] = useState({ id: null, name: '', target: '', initial: '' });
  const [fundMovement, setFundMovement] = useState({ goalId: null, type: 'deposit', amount: '', date: new Date().toISOString().split('T')[0], paymentAccount: 'Tarjeta Nómina' });
  const [investWithdraw, setInvestWithdraw] = useState({ investId: null, amount: '', targetAccount: 'Tarjeta Nómina' });
  const [cardForm, setCardForm] = useState({ id: null, bank: '', alias: '', limit: '', cutDate: '', payDate: '', initialDebt: '' });
  
  const [tempBudgets, setTempBudgets] = useState({});

  // --- Listas Dinámicas ---
  const allPaymentMethods = useMemo(() => {
    const cardMethods = creditCards.map(c => ({ id: c.id, name: c.alias, type: 'credit' }));
    const staticMethods = STATIC_PAYMENT_METHODS.map(m => ({ id: m, name: m, type: 'debit' }));
    return [...staticMethods, ...cardMethods];
  }, [creditCards]);

  // --- Lógica de Negocio ---
  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => t.date.startsWith(currentMonth));
  }, [transactions, currentMonth]);

  const summary = useMemo(() => {
    // 1. Flujo de Caja Mensual
    const income = filteredTransactions.filter(t => t.type === 'income').reduce((acc, curr) => acc + Number(curr.amount), 0);
    const expenses = filteredTransactions.filter(t => t.type === 'expense').reduce((acc, curr) => acc + Number(curr.amount), 0);
    
    // 2. Activos Acumulados
    const totalInvested = investments.reduce((acc, curr) => acc + Number(curr.amount), 0);
    const estReturn = investments.reduce((acc, i) => acc + (Number(i.amount) * (Number(i.rate) / 100)), 0);
    const avgReturnRate = totalInvested > 0 ? (estReturn / totalInvested) * 100 : 0;
    
    const totalSaved = goals.reduce((acc, curr) => acc + Number(curr.current), 0);
    const totalGoalTarget = goals.reduce((acc, curr) => acc + Number(curr.target), 0);
    const goalProgress = totalGoalTarget > 0 ? (totalSaved / totalGoalTarget) * 100 : 0;
    
    // 3. Pasivos (Deuda TC)
    const totalCreditLimit = creditCards.reduce((acc, curr) => acc + Number(curr.limit), 0);
    const totalCreditDebt = creditCards.reduce((acc, curr) => acc + Number(curr.currentBalance || 0), 0);
    const totalAvailableCredit = totalCreditLimit - totalCreditDebt;

    // 4. Liquidez Real por Cuenta (Saldos Históricos Totales)
    // Calculamos saldo real sumando ingresos y restando egresos para cada cuenta de débito/efectivo
    const accountBalances = {};
    let totalLiquidCash = 0;
    
    STATIC_PAYMENT_METHODS.forEach(method => {
       const inc = transactions.filter(t => t.type === 'income' && t.paymentMethod === method).reduce((acc, curr) => acc + Number(curr.amount), 0);
       const exp = transactions.filter(t => t.type === 'expense' && t.paymentMethod === method).reduce((acc, curr) => acc + Number(curr.amount), 0);
       const balance = inc - exp;
       accountBalances[method] = balance;
       totalLiquidCash += balance;
    });

    // 5. Patrimonio Neto Corregido
    // Formula: (Efectivo Líquido + Inversiones + Ahorros) - Deuda TC
    // Nota: El dinero gastado en TC no reduce el efectivo líquido, pero aumenta la deuda, reduciendo el patrimonio correctamente una sola vez.
    const netWorth = (totalLiquidCash + totalInvested + totalSaved) - totalCreditDebt; 

    return { 
      income, expenses, balance: income - expenses, 
      invested: totalInvested, estReturn, avgReturnRate,
      saved: totalSaved, totalGoalTarget, goalProgress,
      netWorth, accountBalances,
      creditStats: { limit: totalCreditLimit, debt: totalCreditDebt, available: totalAvailableCredit }
    };
  }, [filteredTransactions, transactions, investments, goals, creditCards]);

  const expensesByCategory = useMemo(() => {
    const grouped = {};
    filteredTransactions.filter(t => t.type === 'expense').forEach(t => {
      grouped[t.category] = (grouped[t.category] || 0) + Number(t.amount);
    });
    return Object.entries(grouped).sort((a, b) => b[1] - a[1]);
  }, [filteredTransactions]);

  // --- Handlers de Autenticación ---
  const handleRegister = (e) => {
    e.preventDefault();
    if (authForm.pin.length < 4) { setAuthError('El PIN debe tener al menos 4 dígitos'); return; }
    if (authForm.pin !== authForm.confirmPin) { setAuthError('Los PINs no coinciden'); return; }
    setUserProfile({ name: authForm.name, pin: authForm.pin });
    setSessionActive(true);
    setAuthError('');
  };

  const handleLogin = (e) => {
    e.preventDefault();
    if (loginPin === userProfile.pin) { setSessionActive(true); setAuthError(''); setLoginPin(''); } 
    else { setAuthError('PIN Incorrecto'); }
  };

  const handleLogout = () => { if(window.confirm('¿Cerrar sesión?')) setSessionActive(false); };

  // --- Handlers de Negocio ---
  const changeMonth = (increment) => {
    const [year, month] = currentMonth.split('-').map(Number);
    const date = new Date(year, month - 1 + increment, 15);
    const newYear = date.getFullYear();
    const newMonth = String(date.getMonth() + 1).padStart(2, '0');
    setCurrentMonth(`${newYear}-${newMonth}`);
  };

  const formatMonthDisplay = (yyyyMm) => {
    const [year, month] = yyyyMm.split('-');
    const date = new Date(year, month - 1);
    return date.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });
  };

  const handleTransSubmit = (e) => {
    e.preventDefault();
    const amount = Number(transForm.amount);
    
    if (transForm.category === 'Pago de TC' && !transForm.targetCardId) {
      alert("Por favor selecciona qué tarjeta vas a pagar.");
      return;
    }

    const newTransaction = { 
      ...transForm, 
      amount, 
      id: transForm.id || Date.now(),
      description: transForm.category === 'Pago de TC' 
        ? `Pago a Tarjeta: ${creditCards.find(c => String(c.id) === String(transForm.targetCardId))?.alias || 'TC'}`
        : transForm.description
    };

    if (transForm.id) {
      setTransactions(transactions.map(t => t.id === transForm.id ? newTransaction : t));
    } else {
      setTransactions([...transactions, newTransaction]);
    }

    // ACTUALIZACIÓN DE SALDOS DE TARJETA
    if (transForm.type === 'expense') {
      if (transForm.category === 'Pago de TC') {
        // Disminuir Deuda
        setCreditCards(prevCards => prevCards.map(card => {
          if (String(card.id) === String(transForm.targetCardId)) {
            const newBalance = Math.max(0, (card.currentBalance || 0) - amount);
            return { ...card, currentBalance: newBalance };
          }
          return card;
        }));
      } else {
        // Aumentar Deuda (Si es compra con TC)
        const isCreditCard = creditCards.some(c => String(c.id) === String(transForm.paymentMethod));
        if (isCreditCard) {
           setCreditCards(prevCards => prevCards.map(card => {
             if (String(card.id) === String(transForm.paymentMethod)) {
               return { ...card, currentBalance: (card.currentBalance || 0) + amount };
             }
             return card;
           }));
        }
      }
    }

    setTransForm({ 
      id: null, type: 'expense', amount: '', category: '', 
      paymentMethod: 'Tarjeta Nómina', targetCardId: '',
      date: new Date().toISOString().split('T')[0], description: '' 
    });
  };

  const deleteTransaction = (id) => { 
    if(window.confirm('¿Eliminar este movimiento? Nota: Los saldos de tarjetas no se revertirán automáticamente.')) 
      setTransactions(transactions.filter(t => t.id !== id)); 
  };

  const handleCardSubmit = (e) => {
    e.preventDefault();
    const newCard = {
      id: cardForm.id || Date.now(),
      bank: cardForm.bank,
      alias: cardForm.alias,
      limit: Number(cardForm.limit),
      cutDate: cardForm.cutDate,
      payDate: cardForm.payDate,
      currentBalance: Number(cardForm.initialDebt || 0)
    };

    if (cardForm.id) {
      setCreditCards(creditCards.map(c => c.id === cardForm.id ? { ...c, ...newCard, currentBalance: c.currentBalance } : c));
    } else {
      setCreditCards([...creditCards, newCard]);
    }
    setCardForm({ id: null, bank: '', alias: '', limit: '', cutDate: '', payDate: '', initialDebt: '' });
  };

  const deleteCard = (id) => {
    if(window.confirm('¿Eliminar esta tarjeta? Se perderá el historial de deuda.')) {
      setCreditCards(creditCards.filter(c => c.id !== id));
    }
  };

  const handleInvestSubmit = (e) => {
    e.preventDefault();
    const amount = Number(investForm.amount);
    if (amount <= 0) return;

    const data = { 
        ...investForm, 
        amount: amount, 
        rate: Number(investForm.rate), 
        id: investForm.id || Date.now() 
    };

    if (investForm.id) {
        setInvestments(investments.map(i => i.id === investForm.id ? data : i));
    } else {
        setInvestments([...investments, data]);
        // AUTOMATIZACIÓN: Crear egreso en diario
        const newTransaction = {
            id: Date.now() + 1,
            type: 'expense',
            amount: amount,
            category: 'Inversión',
            paymentMethod: investForm.sourceAccount,
            date: investForm.date,
            description: `Apertura Inversión: ${investForm.name}`
        };
        setTransactions(prev => [...prev, newTransaction]);
        alert("Inversión registrada y saldo descontado del origen.");
    }
    setInvestForm({ id: null, name: '', amount: '', term: 'Corto Plazo', rate: '', date: new Date().toISOString().split('T')[0], sourceAccount: 'Tarjeta Nómina' });
  };

  const deleteInvestment = (id) => { if(window.confirm('¿Borrar inversión?')) setInvestments(investments.filter(i => i.id !== id)); };

  const handleInvestWithdraw = (e) => {
      e.preventDefault();
      const amountToWithdraw = Number(investWithdraw.amount);
      const investment = investments.find(i => i.id === investWithdraw.investId);
      if (!investment || amountToWithdraw <= 0 || amountToWithdraw > investment.amount) { alert("Monto inválido"); return; }
      if (amountToWithdraw === investment.amount) { setInvestments(investments.filter(i => i.id !== investWithdraw.investId)); } 
      else { setInvestments(investments.map(i => i.id === investWithdraw.investId ? { ...i, amount: i.amount - amountToWithdraw } : i)); }
      
      // AUTOMATIZACIÓN: Crear ingreso en diario (Retorno)
      const newTransaction = { id: Date.now(), type: 'income', amount: amountToWithdraw, category: 'Inversiones', paymentMethod: investWithdraw.targetAccount, date: new Date().toISOString().split('T')[0], description: `Retiro de inversión: ${investment.name}` };
      setTransactions([...transactions, newTransaction]);
      
      setInvestWithdraw({ investId: null, amount: '', targetAccount: 'Tarjeta Nómina' });
      alert("Retiro exitoso y fondos disponibles en cuenta.");
  };

  const handleGoalSubmit = (e) => {
    e.preventDefault();
    const initialAmount = Number(goalForm.initial || 0);
    const newGoal = { id: Date.now(), name: goalForm.name, target: Number(goalForm.target), current: initialAmount, history: initialAmount > 0 ? [{ id: Date.now(), type: 'deposit', amount: initialAmount, date: new Date().toISOString().split('T')[0], note: 'Apertura' }] : [] };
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

    // AUTOMATIZACIÓN: Crear movimiento en diario
    const goalName = goals.find(g => g.id === fundMovement.goalId)?.name || 'Meta';
    const newTransaction = {
        id: Date.now() + 1,
        type: fundMovement.type === 'deposit' ? 'expense' : 'income',
        amount: amount,
        category: 'Ahorro',
        paymentMethod: fundMovement.paymentAccount,
        date: fundMovement.date,
        description: fundMovement.type === 'deposit' ? `Depósito a Meta: ${goalName}` : `Retiro de Meta: ${goalName}`
    };
    setTransactions(prev => [...prev, newTransaction]);
    setFundMovement({ ...fundMovement, amount: '', paymentAccount: 'Tarjeta Nómina' });
    alert("Movimiento registrado y saldo de cuenta actualizado.");
  };

  const handleExportData = () => {
    const data = { transactions, investments, goals, budgets, creditCards };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup_finanzas_${new Date().toISOString().slice(0,10)}.json`;
    a.click();
  };

  const handleImportData = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const imported = JSON.parse(event.target.result);
        if(window.confirm('Esto reemplazará tus datos actuales. ¿Estás seguro?')) {
          if(imported.transactions) setTransactions(imported.transactions);
          if(imported.investments) setInvestments(imported.investments);
          if(imported.goals) setGoals(imported.goals);
          if(imported.budgets) setBudgets(imported.budgets);
          if(imported.creditCards) setCreditCards(imported.creditCards);
          alert('Datos importados con éxito');
          setShowBackupModal(false);
        }
      } catch (err) { alert('Error al leer el archivo.'); }
    };
    reader.readAsText(file);
  };

  const handleSaveBudgets = () => { setBudgets({...budgets, ...tempBudgets}); setShowBudgetModal(false); };

  // --- VISTAS DE AUTENTICACIÓN ---

  if (!sessionActive) {
    if (!userProfile) {
      // VISTA DE REGISTRO
      return (
        <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-3xl p-8 shadow-2xl animate-fade-in">
             <div className="flex justify-center mb-6"><div className="bg-indigo-100 p-4 rounded-full"><ShieldCheck className="w-12 h-12 text-indigo-600" /></div></div>
             <h2 className="text-2xl font-bold text-center text-slate-800 mb-2">Bienvenido</h2>
             <p className="text-center text-slate-500 text-sm mb-6">Crea tu perfil para proteger tus datos.</p>
             <form onSubmit={handleRegister} className="space-y-4">
               <div><label className="text-xs font-bold text-slate-500 ml-1">Tu Nombre</label><div className="relative"><User className="absolute left-3 top-3 text-slate-400 w-4 h-4"/><input type="text" required placeholder="Ej. Alex" className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" value={authForm.name} onChange={e => setAuthForm({...authForm, name: e.target.value})} /></div></div>
               <div><label className="text-xs font-bold text-slate-500 ml-1">Crear PIN (4 dígitos)</label><div className="relative"><KeyRound className="absolute left-3 top-3 text-slate-400 w-4 h-4"/><input type="password" required maxLength="4" placeholder="****" className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" value={authForm.pin} onChange={e => setAuthForm({...authForm, pin: e.target.value})} /></div></div>
               <div><label className="text-xs font-bold text-slate-500 ml-1">Confirmar PIN</label><div className="relative"><KeyRound className="absolute left-3 top-3 text-slate-400 w-4 h-4"/><input type="password" required maxLength="4" placeholder="****" className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" value={authForm.confirmPin} onChange={e => setAuthForm({...authForm, confirmPin: e.target.value})} /></div></div>
               {authError && <p className="text-red-500 text-xs text-center font-bold">{authError}</p>}
               <button className="w-full py-4 bg-indigo-600 text-white font-bold rounded-xl shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all active:scale-[0.98]">Comenzar</button>
             </form>
          </div>
        </div>
      );
    } else {
      // VISTA DE LOGIN
      return (
        <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-3xl p-8 shadow-2xl animate-fade-in">
             <div className="flex justify-center mb-6"><div className="bg-slate-100 p-4 rounded-full"><Lock className="w-8 h-8 text-slate-600" /></div></div>
             <h2 className="text-2xl font-bold text-center text-slate-800 mb-1">Hola, {userProfile.name}</h2>
             <p className="text-center text-slate-400 text-sm mb-8">Ingresa tu PIN para continuar</p>
             <form onSubmit={handleLogin} className="space-y-6">
               <div className="flex justify-center"><input type="password" autoFocus required maxLength="4" className="w-32 text-center text-3xl tracking-[0.5em] font-bold py-2 border-b-2 border-slate-300 outline-none focus:border-indigo-600 text-slate-800 bg-transparent placeholder:tracking-normal" value={loginPin} onChange={e => setLoginPin(e.target.value)} /></div>
               {authError && <p className="text-red-500 text-sm text-center font-bold animate-pulse">{authError}</p>}
               <button className="w-full py-4 bg-slate-900 text-white font-bold rounded-xl shadow-lg hover:bg-slate-800 transition-all active:scale-[0.98]">Desbloquear</button>
             </form>
             <p className="text-center mt-6 text-xs text-slate-300">Gestor Financiero Pro • Modo Seguro</p>
          </div>
        </div>
      );
    }
  }

  // --- APP PRINCIPAL (Solo si sessionActive es true) ---

  const renderDashboard = () => (
    <div className="space-y-4 animate-fade-in pb-24">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-2 flex items-center justify-between mb-2">
         <button onClick={() => changeMonth(-1)} className="p-2 hover:bg-slate-100 rounded-full text-slate-500"><ChevronLeft size={20}/></button>
         <div className="flex flex-col items-center"><span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Periodo</span><span className="text-slate-800 font-bold capitalize">{formatMonthDisplay(currentMonth)}</span></div>
         <button onClick={() => changeMonth(1)} className="p-2 hover:bg-slate-100 rounded-full text-slate-500"><ChevronRight size={20}/></button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Card className="bg-slate-900 text-white border-none col-span-2 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500 rounded-full blur-3xl opacity-20 -mr-10 -mt-10"></div>
          <div className="flex justify-between items-start z-10 relative mb-4">
             <div>
                <p className="text-slate-400 text-xs font-medium uppercase tracking-wider mb-1">Patrimonio Neto</p>
                <h2 className="text-3xl font-bold tracking-tight">{formatCurrency(summary.netWorth)}</h2>
                <div className="mt-4 flex flex-col"><span className="text-slate-400 text-[10px] uppercase">Balance Mensual</span><span className={`${summary.balance >= 0 ? 'text-green-400' : 'text-red-400'} font-bold text-lg`}>{summary.balance > 0 ? '+' : ''}{formatCurrency(summary.balance)}</span></div>
             </div>
             <div className="flex flex-col items-center gap-2"><MiniPieChart income={summary.income} expenses={summary.expenses} /><div onClick={() => { setTempBudgets(budgets); setShowBudgetModal(true); }} className="cursor-pointer bg-white/10 hover:bg-white/20 p-2 rounded-lg backdrop-blur-sm transition-colors mt-1"><Settings className="text-white w-4 h-4" /></div></div>
          </div>
        </Card>

        {/* Tarjeta Resumen de Crédito */}
        <Card className="col-span-2 bg-gradient-to-r from-slate-800 to-slate-700 text-white p-4 relative overflow-hidden">
            <div className="flex items-center gap-2 mb-2">
               <CreditCard className="w-4 h-4 text-sky-400" />
               <span className="text-xs font-bold text-sky-300 uppercase">Estado Tarjetas Crédito</span>
            </div>
            <div className="flex justify-between items-end">
               <div>
                  <p className="text-xs text-slate-400">Deuda Total</p>
                  <p className="text-xl font-bold text-white">{formatCurrency(summary.creditStats.debt)}</p>
               </div>
               <div className="text-right">
                  <p className="text-xs text-slate-400">Disponible</p>
                  <p className="text-lg font-bold text-green-400">{formatCurrency(summary.creditStats.available)}</p>
               </div>
            </div>
            <div className="w-full bg-slate-600 rounded-full h-1.5 mt-3">
               <div 
                 className="bg-sky-400 h-1.5 rounded-full transition-all" 
                 style={{width: `${Math.min(100, (summary.creditStats.debt / (summary.creditStats.limit || 1)) * 100)}%`}}
               ></div>
            </div>
        </Card>

        {/* Tarjeta de Liquidez */}
        <Card className="col-span-2 bg-white border-slate-100 p-4">
           <div className="flex items-center gap-2 mb-3"><Wallet className="w-4 h-4 text-slate-500" /><span className="text-xs font-bold text-slate-700 uppercase">Liquidez por Cuenta (Débito/Efectivo)</span></div>
           <div className="grid grid-cols-2 gap-3">
              {STATIC_PAYMENT_METHODS.map(method => (
                <div key={method} className="p-3 bg-slate-50 rounded-xl">
                   <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">{method}</p>
                   <p className="font-bold text-slate-800">{formatCurrency(summary.accountBalances[method] || 0)}</p>
                </div>
              ))}
           </div>
        </Card>

        {/* VISTA GENERAL (Metas e Inversiones) */}
        <Card className="col-span-1 bg-pink-50 border-pink-100 p-4 relative overflow-hidden">
           <div className="relative z-10">
              <div className="flex items-center gap-2 mb-2">
                 <Target className="w-4 h-4 text-pink-600" />
                 <span className="text-xs font-bold text-pink-700 uppercase">Ahorros</span>
              </div>
              <p className="text-lg font-bold text-slate-800">{formatCurrency(summary.saved)}</p>
              <div className="w-full bg-white/50 rounded-full h-1.5 mt-2">
                 <div className="bg-pink-500 h-1.5 rounded-full" style={{width: `${summary.goalProgress}%`}}></div>
              </div>
              <p className="text-[10px] text-pink-600 mt-1">{Math.round(summary.goalProgress)}% de la meta global</p>
           </div>
        </Card>

        <Card className="col-span-1 bg-purple-50 border-purple-100 p-4 relative overflow-hidden">
           <div className="relative z-10">
              <div className="flex items-center gap-2 mb-2">
                 <TrendingUp className="w-4 h-4 text-purple-600" />
                 <span className="text-xs font-bold text-purple-700 uppercase">Inversiones</span>
              </div>
              <p className="text-lg font-bold text-slate-800">{formatCurrency(summary.invested)}</p>
              <p className="text-[10px] text-purple-600 mt-1 font-medium">
                 ROI Est: <span className="text-green-600">+{summary.avgReturnRate.toFixed(1)}%</span>
              </p>
           </div>
        </Card>

        {/* Ingresos/Egresos */}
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

      {/* Control de Presupuesto */}
      <Card>
        <div className="flex justify-between items-center mb-4">
           <h3 className="text-base font-bold text-slate-800 flex items-center">
             <PieChart className="w-5 h-5 mr-2 text-indigo-500" /> Presupuestos
           </h3>
           <button onClick={() => { setTempBudgets(budgets); setShowBudgetModal(true); }} className="text-xs text-indigo-600 font-bold bg-indigo-50 px-2 py-1 rounded-lg">
              Editar Límites
           </button>
        </div>
        
        <div className="space-y-5">
          {expensesByCategory.length === 0 ? (
            <div className="text-center py-6 text-slate-400 text-sm">Sin gastos registrados este mes</div>
          ) : (
            expensesByCategory.map(([cat, amount]) => {
              const limit = budgets[cat] || 0;
              const hasLimit = limit > 0;
              let percentage = 0;
              let progressColor = 'bg-slate-200';
              let textColor = 'text-slate-500';

              if (hasLimit) {
                 percentage = Math.min(100, Math.round((amount / limit) * 100));
                 if (percentage >= 100) { progressColor = 'bg-red-500'; textColor = 'text-red-600 font-bold'; }
                 else if (percentage >= 80) { progressColor = 'bg-amber-500'; textColor = 'text-amber-600 font-bold'; }
                 else { progressColor = 'bg-green-500'; textColor = 'text-green-600'; }
              } else {
                 progressColor = 'bg-indigo-300';
              }

              return (
                <div key={cat} className="group">
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="font-medium text-slate-700">{cat}</span>
                    <div className="text-right">
                       <span className={textColor}>{formatCurrency(amount)}</span>
                       {hasLimit && <span className="text-slate-400 ml-1">/ {formatCurrency(limit)}</span>}
                    </div>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                    <div 
                      className={`h-2.5 rounded-full transition-all duration-500 ${progressColor}`} 
                      style={{ width: hasLimit ? `${percentage}%` : '100%' }}
                    ></div>
                  </div>
                  {hasLimit && percentage >= 100 && (
                     <p className="text-[10px] text-red-500 mt-1 flex items-center gap-1"><AlertTriangle size={10}/> ¡Presupuesto excedido!</p>
                  )}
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
      <Card className="bg-slate-50 border-slate-200">
        <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center uppercase tracking-wide">
          {transForm.id ? 'Editar' : 'Nuevo Movimiento'}
        </h3>
        <form onSubmit={handleTransSubmit} className="space-y-3">
          <div className="flex bg-white rounded-lg p-1 shadow-sm border border-slate-200">
            <button type="button" className={`flex-1 py-2 text-xs font-bold rounded-md transition-all ${transForm.type === 'income' ? 'bg-green-50 text-green-700' : 'text-slate-400 hover:text-slate-600'}`} onClick={() => setTransForm({...transForm, type: 'income', category: INCOME_SOURCES[0]})}>INGRESO</button>
            <div className="w-px bg-slate-200 my-1"></div>
            <button type="button" className={`flex-1 py-2 text-xs font-bold rounded-md transition-all ${transForm.type === 'expense' ? 'bg-red-50 text-red-700' : 'text-slate-400 hover:text-slate-600'}`} onClick={() => setTransForm({...transForm, type: 'expense', category: EXPENSE_CATEGORIES[0]})}>EGRESO</button>
          </div>
          <div className="grid grid-cols-2 gap-3">
             <div className="col-span-1"><input type="number" required placeholder="$ 0.00" className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-lg font-bold text-slate-800 placeholder:text-slate-300" value={transForm.amount} onChange={e => setTransForm({...transForm, amount: e.target.value})} /></div>
             <div className="col-span-1"><input type="date" required className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm text-slate-600" value={transForm.date} onChange={e => setTransForm({...transForm, date: e.target.value})} /></div>
          </div>
          <select className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm text-slate-700 appearance-none" value={transForm.category} onChange={e => setTransForm({...transForm, category: e.target.value})}>
            {transForm.type === 'income' ? INCOME_SOURCES.map(s => <option key={s} value={s}>{s}</option>) : EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          {transForm.category === 'Pago de TC' ? (
            <div className="bg-indigo-50 p-3 rounded-xl border border-indigo-100 space-y-3">
               <div className="flex items-center gap-2 text-indigo-700 mb-1"><RefreshCw size={14} /> <span className="text-xs font-bold uppercase">Configurar Pago</span></div>
               <div><label className="text-[10px] text-slate-500 font-bold ml-1">¿Qué tarjeta pagas?</label><select required className="w-full px-3 py-2 bg-white border border-indigo-200 rounded-lg text-sm outline-none" value={transForm.targetCardId} onChange={e => setTransForm({...transForm, targetCardId: e.target.value})}><option value="">Seleccionar Tarjeta...</option>{creditCards.map(c => <option key={c.id} value={c.id}>{c.alias} - Deuda: {formatCurrency(c.currentBalance)}</option>)}</select></div>
               <div><label className="text-[10px] text-slate-500 font-bold ml-1">¿De dónde sale el dinero?</label><select required className="w-full px-3 py-2 bg-white border border-indigo-200 rounded-lg text-sm outline-none" value={transForm.paymentMethod} onChange={e => setTransForm({...transForm, paymentMethod: e.target.value})}>{STATIC_PAYMENT_METHODS.map(m => <option key={m} value={m}>{m}</option>)}</select></div>
            </div>
          ) : (
             <div className="space-y-1"><label className="text-[10px] text-slate-400 ml-2 uppercase font-bold">Método de Pago / Cuenta</label><select className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm text-slate-700 appearance-none" value={transForm.paymentMethod} onChange={e => setTransForm({...transForm, paymentMethod: e.target.value})}>{allPaymentMethods.map(m => (<option key={m.id} value={m.id}>{m.name} {m.type === 'credit' ? '(Crédito)' : ''}</option>))}</select></div>
          )}
          <input type="text" className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm" placeholder="Descripción (Opcional)" value={transForm.description} onChange={e => setTransForm({...transForm, description: e.target.value})} />
          <button type="submit" className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold text-sm active:scale-95 transition-transform">{transForm.category === 'Pago de TC' ? 'Registrar Pago' : (transForm.id ? 'Actualizar' : 'Guardar Movimiento')}</button>
        </form>
      </Card>
      <div>
        <div className="flex justify-between items-end mb-3 ml-1"><h3 className="text-sm font-bold text-slate-400 uppercase">Historial {formatMonthDisplay(currentMonth)}</h3><span className="text-xs bg-slate-100 px-2 py-1 rounded text-slate-500">{filteredTransactions.length} movs</span></div>
        <div className="space-y-3">
          {filteredTransactions.length === 0 ? <div className="p-8 text-center bg-white rounded-2xl border border-dashed border-slate-200"><p className="text-slate-400 text-sm">Sin movimientos en este mes</p></div> : 
            filteredTransactions.sort((a,b) => new Date(b.date) - new Date(a.date)).map(t => {
               const methodObj = allPaymentMethods.find(m => String(m.id) === String(t.paymentMethod));
               const methodName = methodObj ? methodObj.name : t.paymentMethod;
               return (
              <div key={t.id} onClick={() => setTransForm(t)} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm active:scale-[0.98] transition-transform flex justify-between items-center cursor-pointer">
                <div className="flex items-center gap-3"><div className={`w-10 h-10 rounded-full flex items-center justify-center ${t.type === 'income' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>{t.type === 'income' ? <ArrowUpCircle size={20}/> : <DollarSign size={20}/>}</div><div><p className="font-bold text-slate-800 text-sm">{t.category}</p><div className="flex gap-2 text-xs text-slate-400"><span>{t.date}</span><span>•</span><span className="font-medium text-slate-500">{methodName}</span></div></div></div>
                <div className="text-right"><p className={`font-bold text-sm ${t.type === 'income' ? 'text-green-600' : 'text-slate-900'}`}>{t.type === 'income' ? '+' : '-'}{formatCurrency(t.amount)}</p><button onClick={(e) => { e.stopPropagation(); deleteTransaction(t.id); }} className="text-xs text-red-400 mt-1 px-2 py-1 bg-red-50 rounded-md">Eliminar</button></div>
              </div>
            )})
          }
        </div>
      </div>
    </div>
  );

  const renderCreditCards = () => (
    <div className="space-y-6 animate-fade-in pb-24">
       <Card className="bg-gradient-to-br from-slate-900 to-slate-800 text-white border-none p-6">
          <div className="flex items-center gap-2 mb-4"><CreditCard className="w-5 h-5 text-sky-400" /><h3 className="font-bold text-lg">Mis Tarjetas de Crédito</h3></div>
          <div className="grid grid-cols-3 gap-4 border-t border-slate-700 pt-4">
             <div><p className="text-[10px] text-slate-400 uppercase">Límite Total</p><p className="font-bold text-sm">{formatCurrency(summary.creditStats.limit)}</p></div>
             <div><p className="text-[10px] text-slate-400 uppercase">Deuda Actual</p><p className="font-bold text-sm text-red-300">{formatCurrency(summary.creditStats.debt)}</p></div>
             <div><p className="text-[10px] text-slate-400 uppercase">Disponible</p><p className="font-bold text-sm text-green-400">{formatCurrency(summary.creditStats.available)}</p></div>
          </div>
       </Card>
       <Card>
          <h3 className="text-sm font-bold text-slate-800 mb-3 uppercase flex items-center gap-2"><Plus className="w-4 h-4"/> Agregar Nueva Tarjeta</h3>
          <form onSubmit={handleCardSubmit} className="space-y-3">
             <div className="grid grid-cols-2 gap-3"><input required className="px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 text-sm outline-none" placeholder="Banco (Ej. BBVA)" value={cardForm.bank} onChange={e => setCardForm({...cardForm, bank: e.target.value})} /><input required className="px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 text-sm outline-none" placeholder="Alias (Ej. Oro)" value={cardForm.alias} onChange={e => setCardForm({...cardForm, alias: e.target.value})} /></div>
             <div className="grid grid-cols-2 gap-3"><input required type="number" className="px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 text-sm outline-none" placeholder="Límite ($)" value={cardForm.limit} onChange={e => setCardForm({...cardForm, limit: e.target.value})} /><input type="number" className="px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 text-sm outline-none" placeholder="Deuda Inicial ($)" value={cardForm.initialDebt} onChange={e => setCardForm({...cardForm, initialDebt: e.target.value})} /></div>
             <div className="grid grid-cols-2 gap-3"><div><label className="text-[10px] text-slate-400 font-bold ml-1">Día Corte</label><input type="number" min="1" max="31" className="w-full px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 text-sm outline-none" placeholder="Ej. 15" value={cardForm.cutDate} onChange={e => setCardForm({...cardForm, cutDate: e.target.value})} /></div><div><label className="text-[10px] text-slate-400 font-bold ml-1">Día Pago</label><input type="number" min="1" max="31" className="w-full px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 text-sm outline-none" placeholder="Ej. 5" value={cardForm.payDate} onChange={e => setCardForm({...cardForm, payDate: e.target.value})} /></div></div>
             <button className="w-full py-3 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-bold text-sm">Guardar Tarjeta</button>
          </form>
       </Card>
       <div className="space-y-4">
          {creditCards.map(card => {
             const percentUsed = Math.min(100, (card.currentBalance / card.limit) * 100);
             return (
                <div key={card.id} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 relative">
                   <button onClick={() => deleteCard(card.id)} className="absolute top-4 right-4 text-slate-300 hover:text-red-500"><X size={18}/></button>
                   <div className="flex items-center gap-3 mb-4"><div className="w-10 h-10 rounded-full bg-sky-50 flex items-center justify-center text-sky-600"><Landmark size={20} /></div><div><h4 className="font-bold text-slate-800">{card.bank} <span className="font-normal text-slate-500">- {card.alias}</span></h4><p className="text-[10px] text-slate-400">Corte: día {card.cutDate} • Límite Pago: día {card.payDate}</p></div></div>
                   <div className="space-y-2"><div className="flex justify-between text-xs"><span className="text-slate-500">Deuda: <span className="font-bold text-slate-800">{formatCurrency(card.currentBalance)}</span></span><span className="text-slate-500">Límite: {formatCurrency(card.limit)}</span></div><div className="w-full bg-slate-100 rounded-full h-2"><div className={`h-2 rounded-full transition-all ${percentUsed > 80 ? 'bg-red-500' : 'bg-sky-500'}`} style={{width: `${percentUsed}%`}}></div></div><div className="text-right"><span className="text-xs font-bold text-green-600">Disponible: {formatCurrency(card.limit - card.currentBalance)}</span></div></div>
                </div>
             )
          })}
          {creditCards.length === 0 && (<p className="text-center text-slate-400 text-sm py-10">No has registrado tarjetas de crédito.</p>)}
       </div>
    </div>
  );

  const renderInvestments = () => (
    <div className="space-y-4 animate-fade-in pb-24">
      <Card className="bg-gradient-to-br from-indigo-600 to-purple-800 text-white border-none p-6">
         <div className="flex justify-between items-start">
           <div><p className="text-indigo-200 text-xs font-medium uppercase tracking-wider mb-1">Portafolio Total</p><h2 className="text-3xl font-bold">{formatCurrency(summary.invested)}</h2></div>
           <div className="bg-white/10 p-2 rounded-lg backdrop-blur-sm"><TrendingUp className="text-white w-6 h-6" /></div>
         </div>
         <div className="mt-4 pt-4 border-t border-white/10"><p className="text-xs text-indigo-200">Retorno Anual Estimado</p><p className="text-xl font-bold text-green-300">+{formatCurrency(investments.reduce((acc, curr) => acc + (curr.amount * (curr.rate/100)), 0))}</p></div>
      </Card>
      <Card>
          <h3 className="text-sm font-bold text-slate-800 mb-3 uppercase">Registrar Inversión</h3>
          <form onSubmit={handleInvestSubmit} className="space-y-3">
            <input className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm" placeholder="Nombre (Ej. CETES)" value={investForm.name} required onChange={e => setInvestForm({...investForm, name: e.target.value})} />
            <div className="grid grid-cols-2 gap-3"><input type="number" className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm" placeholder="Monto ($)" value={investForm.amount} required onChange={e => setInvestForm({...investForm, amount: e.target.value})} /><input type="number" step="0.01" className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm" placeholder="Tasa %" value={investForm.rate} required onChange={e => setInvestForm({...investForm, rate: e.target.value})} /></div>
            <div className="grid grid-cols-2 gap-3"><select className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm" value={investForm.term} onChange={e => setInvestForm({...investForm, term: e.target.value})} >{INVESTMENT_TERMS.map(t => <option key={t} value={t}>{t}</option>)}</select><div><label className="text-[10px] text-slate-400 font-bold ml-1">Origen de los fondos</label><select className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm" value={investForm.sourceAccount} onChange={e => setInvestForm({...investForm, sourceAccount: e.target.value})}>{STATIC_PAYMENT_METHODS.map(m => <option key={m} value={m}>{m}</option>)}</select></div></div>
            <button className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold text-sm">Agregar</button>
          </form>
      </Card>
      <div className="space-y-3">{investments.map(inv => (<div key={inv.id} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm relative"><button onClick={() => deleteInvestment(inv.id)} className="absolute top-4 right-4 text-slate-300 hover:text-red-500"><X size={18}/></button><div className="flex gap-3 items-center mb-3"><div className="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold text-xs">{inv.rate}%</div><div><h4 className="font-bold text-slate-800 text-sm">{inv.name}</h4><p className="text-xs text-slate-500">{inv.term}</p></div></div><div className="flex justify-between items-end border-t border-slate-50 pt-3 mb-2"><div><p className="text-xs text-slate-400">Capital</p><p className="text-sm font-bold text-slate-700">{formatCurrency(inv.amount)}</p></div><div className="text-right"><p className="text-xs text-slate-400">Ganancia/Año</p><p className="text-sm font-bold text-green-600">+{formatCurrency(inv.amount * (inv.rate/100))}</p></div></div><button onClick={() => setInvestWithdraw({ investId: inv.id, amount: inv.amount, targetAccount: 'Tarjeta Nómina' })} className="w-full py-2 bg-slate-50 hover:bg-slate-100 text-slate-600 text-xs font-bold rounded-lg flex items-center justify-center gap-2"><LogOut size={14}/> Retirar Inversión</button>{investWithdraw.investId === inv.id && (<form onSubmit={handleInvestWithdraw} className="mt-2 bg-slate-50 p-3 rounded-lg animate-fade-in border border-slate-200"><p className="text-xs font-bold text-slate-500 mb-2 uppercase">Confirmar Retiro</p><div className="space-y-2"><div><label className="text-[10px] text-slate-400">Monto a retirar</label><input type="number" max={inv.amount} className="w-full px-2 py-1 text-sm border rounded outline-none" value={investWithdraw.amount} onChange={e => setInvestWithdraw({...investWithdraw, amount: e.target.value})} /></div><div><label className="text-[10px] text-slate-400">Destino del dinero</label><select className="w-full px-2 py-1 text-sm border rounded outline-none bg-white" value={investWithdraw.targetAccount} onChange={e => setInvestWithdraw({...investWithdraw, targetAccount: e.target.value})}>{STATIC_PAYMENT_METHODS.map(m => <option key={m} value={m}>{m}</option>)}</select></div><div className="flex gap-2 mt-1"><button type="button" onClick={() => setInvestWithdraw({ investId: null, amount: '', targetAccount: 'Tarjeta Nómina' })} className="flex-1 py-1 bg-white border border-slate-300 rounded text-xs text-slate-500">Cancelar</button><button className="flex-1 py-1 bg-slate-800 text-white rounded text-xs font-bold">Confirmar</button></div></div></form>)}</div>))}</div>
    </div>
  );

  const renderGoals = () => (
    <div className="space-y-6 animate-fade-in pb-24">
      <Card className={`${document.getElementById('goalFormContent')?.classList.contains('hidden') ? 'bg-pink-50 border-pink-100' : 'bg-white'}`}>
        <div className="flex justify-between items-center cursor-pointer" onClick={() => document.getElementById('goalFormContent').classList.toggle('hidden')}><h3 className="text-sm font-bold text-pink-700 flex items-center uppercase"><Plus className="w-4 h-4 mr-2" /> Nueva Meta de Ahorro</h3></div>
        <div id="goalFormContent" className="hidden mt-4">
          <form onSubmit={handleGoalSubmit} className="space-y-3">
            <input required className="w-full px-3 py-2.5 bg-slate-50 rounded-xl border-none text-sm" placeholder="Nombre (Ej. Viaje)" value={goalForm.name} onChange={e => setGoalForm({...goalForm, name: e.target.value})} />
            <div className="flex gap-3"><input type="number" required className="flex-1 px-3 py-2.5 bg-slate-50 rounded-xl border-none text-sm" placeholder="Meta ($)" value={goalForm.target} onChange={e => setGoalForm({...goalForm, target: e.target.value})} /><input type="number" className="flex-1 px-3 py-2.5 bg-slate-50 rounded-xl border-none text-sm" placeholder="Inicio ($)" value={goalForm.initial} onChange={e => setGoalForm({...goalForm, initial: e.target.value})} /></div>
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
               <div className="flex justify-between items-center mb-3"><h4 className="font-bold text-lg text-slate-800">{goal.name}</h4><div className="bg-slate-100 px-3 py-1 rounded-full text-xs font-bold text-slate-600">{percent}%</div></div>
               <div className="mb-4"><div className="flex justify-between text-xs text-slate-400 mb-2"><span className="text-slate-800 font-semibold">{formatCurrency(goal.current)}</span><span>de {formatCurrency(goal.target)}</span></div><div className="w-full bg-slate-100 rounded-full h-4 overflow-hidden"><div className="bg-gradient-to-r from-pink-400 to-rose-500 h-4 rounded-full transition-all duration-700" style={{width: `${percent}%`}}></div></div></div>
               <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => setFundMovement({...fundMovement, goalId: goal.id, type: 'deposit'})} className={`py-2 text-xs font-bold rounded-xl border ${fundMovement.goalId === goal.id && fundMovement.type === 'deposit' ? 'bg-green-50 border-green-200 text-green-700' : 'bg-slate-50 border-slate-100 text-slate-500'}`}>+ Ingresar</button>
                  <button onClick={() => setFundMovement({...fundMovement, goalId: goal.id, type: 'withdraw'})} className={`py-2 text-xs font-bold rounded-xl border ${fundMovement.goalId === goal.id && fundMovement.type === 'withdraw' ? 'bg-red-50 border-red-200 text-red-700' : 'bg-slate-50 border-slate-100 text-slate-500'}`}>- Retirar</button>
               </div>
               
               {fundMovement.goalId === goal.id && (
                 <form onSubmit={handleFundMovement} className="mt-3 flex flex-col gap-2 animate-fade-in bg-slate-50 p-3 rounded-xl">
                    <p className="text-xs font-bold text-slate-500 uppercase mb-1">{fundMovement.type === 'deposit' ? 'Registrar Depósito' : 'Registrar Retiro'}</p>
                    <div className="space-y-2">
                       <div className="flex gap-2"><input type="date" required className="w-1/2 px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm outline-none" value={fundMovement.date} onChange={e => setFundMovement({...fundMovement, date: e.target.value})} /><input type="number" required placeholder="$ Monto" className="w-1/2 px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm outline-none font-bold text-slate-700" value={fundMovement.amount} onChange={e => setFundMovement({...fundMovement, amount: e.target.value})} /></div>
                       <div><label className="text-[10px] text-slate-400 font-bold ml-1">{fundMovement.type === 'deposit' ? 'Origen del dinero (Egreso)' : 'Destino del dinero (Ingreso)'}</label><select required className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm outline-none" value={fundMovement.paymentAccount} onChange={e => setFundMovement({...fundMovement, paymentAccount: e.target.value})}>{STATIC_PAYMENT_METHODS.map(m => <option key={m} value={m}>{m}</option>)}</select></div>
                    </div>
                    <button className="w-full bg-slate-800 text-white rounded-lg text-xs font-bold py-2 mt-1">Confirmar Operación</button>
                 </form>
               )}

               <div className="mt-4 border-t border-slate-100 pt-3"><div className="flex items-center gap-1 mb-2 text-slate-400"><Clock size={12} /><span className="text-[10px] font-bold uppercase">Historial de Movimientos</span></div><div className="max-h-24 overflow-y-auto pr-1 space-y-1 custom-scrollbar">{goal.history && goal.history.length > 0 ? (goal.history.sort((a,b) => new Date(b.date) - new Date(a.date)).map(h => (<div key={h.id} className="flex justify-between text-xs text-slate-500 hover:bg-slate-50 p-1 rounded"><span>{h.date}</span><span className={h.type === 'deposit' ? 'text-green-600 font-medium' : 'text-red-500 font-medium'}>{h.type === 'deposit' ? '+' : '-'} {formatCurrency(h.amount)}</span></div>))) : (<p className="text-[10px] text-slate-300 italic">Sin movimientos registrados</p>)}</div></div>
             </div>
           );
        })}
      </div>
    </div>
  );

  const renderBudgetModal = () => (
    <div className="fixed inset-0 z-[100] flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in p-0 md:p-4">
       <div className="bg-white w-full md:w-[500px] h-[85vh] md:h-auto md:max-h-[85vh] md:rounded-3xl rounded-t-3xl p-6 shadow-2xl relative slide-up flex flex-col">
          <div className="flex justify-between items-center mb-4 flex-shrink-0"><h3 className="text-xl font-bold text-slate-900">Definir Presupuestos</h3><button onClick={() => setShowBudgetModal(false)} className="p-2 bg-slate-100 rounded-full hover:bg-slate-200 transition-colors"><X size={20}/></button></div>
          <div className="overflow-y-auto flex-1 space-y-3 pr-2 custom-scrollbar"><p className="text-sm text-slate-500 mb-2">Define cuánto quieres gastar máximo al mes por categoría. Deja en 0 si no aplica.</p>{EXPENSE_CATEGORIES.map(cat => (<div key={cat} className="flex justify-between items-center bg-slate-50 p-3 rounded-xl border border-slate-100"><span className="font-medium text-slate-700 text-sm truncate pr-2">{cat}</span><div className="flex items-center gap-2"><span className="text-slate-400 text-sm">$</span><input type="number" placeholder="0" className="w-24 px-2 py-1 rounded-lg border border-slate-200 text-right font-bold text-slate-800 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500" value={tempBudgets[cat] !== undefined ? tempBudgets[cat] : (budgets[cat] || '')} onChange={(e) => setTempBudgets({...tempBudgets, [cat]: Number(e.target.value)})} /></div></div>))}</div>
          <div className="mt-4 pt-2 border-t border-slate-100 flex-shrink-0"><button onClick={handleSaveBudgets} className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-lg shadow-indigo-200 transition-all active:scale-[0.98]">Guardar Cambios</button></div>
       </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      <div className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-100 pt-safe-top">
        <div className="flex justify-between items-center px-5 py-4">
           <div className="flex items-center gap-2"><div className="bg-indigo-600 p-2 rounded-xl"><Wallet className="text-white w-5 h-5"/></div><span className="font-bold text-lg text-slate-900 tracking-tight">Gestor Pro</span></div>
           <div className="flex gap-2">
             <button onClick={handleLogout} className="bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-500 p-2 rounded-full transition-colors mr-1"><LogOut size={20}/></button>
             <button onClick={() => setShowBackupModal(true)} className="bg-slate-100 hover:bg-slate-200 text-slate-600 p-2 rounded-full transition-colors"><Settings size={20} /></button>
             <button onClick={() => setShowInstallModal(true)} className="bg-slate-900 hover:bg-slate-800 text-white p-2 rounded-full transition-colors shadow-lg shadow-slate-300"><Download size={20} /></button>
           </div>
        </div>
      </div>
      <div className="px-5 pt-4 mx-auto max-w-2xl">
        {activeTab === 'dashboard' && renderDashboard()}
        {activeTab === 'transactions' && renderTransactions()}
        {activeTab === 'investments' && renderInvestments()}
        {activeTab === 'credit-cards' && renderCreditCards()}
        {activeTab === 'goals' && renderGoals()}
      </div>
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 pb-safe-bottom z-40 shadow-[0_-5px_20px_-5px_rgba(0,0,0,0.1)]">
        <div className="flex justify-around items-center px-2 pt-2 h-16 max-w-2xl mx-auto">
          {[{ id: 'dashboard', label: 'Análisis', icon: Activity }, { id: 'transactions', label: 'Diario', icon: DollarSign }, { id: 'credit-cards', label: 'Tarjetas', icon: CreditCard }, { id: 'investments', label: 'Inversión', icon: TrendingUp }, { id: 'goals', label: 'Metas', icon: Target }].map(tab => (
             <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${activeTab === tab.id ? 'text-indigo-600' : 'text-slate-400'}`}><div className={`p-1 rounded-full transition-all ${activeTab === tab.id ? 'bg-indigo-50 transform scale-110' : ''}`}><tab.icon className="w-6 h-6" strokeWidth={activeTab === tab.id ? 2.5 : 2} /></div><span className="text-[10px] font-medium">{tab.label}</span></button>
          ))}
        </div>
      </div>
      
      {showInstallModal && <div className="fixed inset-0 z-[100] flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in"><div className="bg-white w-full md:w-[400px] md:rounded-3xl rounded-t-3xl p-8 pb-10 shadow-2xl relative slide-up"><button onClick={() => setShowInstallModal(false)} className="absolute top-4 right-4 p-2 bg-slate-100 rounded-full text-slate-500 hover:text-slate-900"><X size={20} /></button><div className="text-center"><h3 className="text-2xl font-bold text-slate-900 mb-2">Instalar App</h3><p className="text-slate-500 text-sm mb-4">Usa la opción "Compartir" en Safari y luego "Agregar a Inicio" para instalar.</p><button onClick={() => setShowInstallModal(false)} className="mt-4 w-full py-4 bg-slate-900 text-white rounded-2xl font-bold text-lg">Entendido</button></div></div></div>}
      {showBackupModal && (<div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in p-4"><div className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl relative slide-up"><button onClick={() => setShowBackupModal(false)} className="absolute top-4 right-4 p-2 bg-slate-100 rounded-full text-slate-500 hover:text-slate-900"><X size={20}/></button><h3 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2"><Settings className="w-5 h-5"/> Respaldo de Datos</h3><div className="space-y-4"><button onClick={handleExportData} className="w-full py-4 bg-indigo-50 border border-indigo-100 rounded-2xl flex flex-col items-center justify-center gap-2 hover:bg-indigo-100 transition-colors"><Download className="text-indigo-600 w-6 h-6"/><span className="font-bold text-indigo-700">Exportar Archivo</span><span className="text-xs text-indigo-400">Guardar copia de seguridad</span></button><div className="w-full py-4 bg-slate-50 border border-slate-100 rounded-2xl flex flex-col items-center justify-center gap-2 relative overflow-hidden"><Upload className="text-slate-600 w-6 h-6"/><span className="font-bold text-slate-700">Restaurar Copia</span><span className="text-xs text-slate-400">Seleccionar archivo .json</span><input type="file" accept=".json" onChange={handleImportData} className="absolute inset-0 opacity-0 cursor-pointer" /></div></div></div></div>)}
      {showBudgetModal && renderBudgetModal()}

      <style>{`
        .pt-safe-top { padding-top: max(env(safe-area-inset-top), 20px); }
        .pb-safe-bottom { padding-bottom: max(env(safe-area-inset-bottom), 20px); }
        .animate-fade-in { animation: fadeIn 0.4s ease-out forwards; }
        .slide-up { animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #f1f5f9; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
      `}</style>
    </div>
  );
}