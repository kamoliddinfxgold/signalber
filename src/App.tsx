import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  Activity, 
  Shield, 
  Zap, 
  Clock, 
  BarChart3, 
  RefreshCw,
  Search,
  ChevronRight,
  Bell,
  Settings,
  Menu,
  X
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { generateSignals, TradingSignal } from './services/gemini';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Mock data for charts
const generateChartData = (base: number, volatility: number) => {
  return Array.from({ length: 20 }, (_, i) => ({
    time: `${10 + i}:00`,
    value: base + (Math.random() - 0.5) * volatility
  }));
};

const XAU_DATA = generateChartData(2150, 40);
const EUR_DATA = generateChartData(1.0850, 0.0050);

export default function App() {
  const [activePair, setActivePair] = useState<'XAU/USD' | 'EUR/USD'>('XAU/USD');
  const [signals, setSignals] = useState<TradingSignal[]>([]);
  const [currentPrice, setCurrentPrice] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const [chartData, setChartData] = useState<{time: string, open: number, high: number, low: number, close: number, body: [number, number]}[]>([]);

  const [prevPrice, setPrevPrice] = useState<number>(0);

  const fetchSignals = async () => {
    setLoading(true);
    const result = await generateSignals(activePair);
    
    if (result.currentPrice > 0) {
      setPrevPrice(currentPrice || result.currentPrice);
      setCurrentPrice(result.currentPrice);
      setSignals(result.signals);
      
      // Generate OHLC chart data around the actual current price (MT5 Style)
      const volatility = activePair === 'XAU/USD' ? 10 : 0.0010;
      let lastClose = result.currentPrice - (Math.random() * volatility * 5);
      
      const newChartData = Array.from({ length: 30 }, (_, i) => {
        const open = lastClose;
        const close = open + (Math.random() - 0.5) * volatility;
        const high = Math.max(open, close) + Math.random() * (volatility * 0.5);
        const low = Math.min(open, close) - Math.random() * (volatility * 0.5);
        lastClose = close;
        
        return {
          time: `${new Date(Date.now() - (30 - i) * 900000).getHours()}:${new Date(Date.now() - (30 - i) * 900000).getMinutes().toString().padStart(2, '0')}`,
          open,
          high,
          low,
          close,
          body: [Math.min(open, close), Math.max(open, close)] as [number, number]
        };
      });
      setChartData(newChartData);
    }
    
    setLoading(false);
    setLastUpdate(new Date());
  };

  // Custom Candlestick Shape for Recharts
  const Candlestick = (props: any) => {
    const { x, y, width, height, payload } = props;
    if (!payload) return null;

    const { open, close, high, low } = payload;
    const isBullish = close >= open;
    const color = isBullish ? '#22c55e' : '#ef4444';
    
    const bodyMiddle = x + width / 2;
    const bodyHeight = Math.max(height, 1);
    const priceDiff = Math.abs(open - close) || 0.0001; // Avoid division by zero
    const pixelPerPrice = bodyHeight / priceDiff;

    const highY = y - (high - Math.max(open, close)) * pixelPerPrice;
    const lowY = y + bodyHeight + (Math.min(open, close) - low) * pixelPerPrice;
    
    return (
      <g>
        {/* Wick - High to Low */}
        <line
          x1={bodyMiddle}
          y1={highY}
          x2={bodyMiddle}
          y2={lowY}
          stroke={color}
          strokeWidth={1}
        />
        {/* Body */}
        <rect
          x={x}
          y={y}
          width={width}
          height={bodyHeight}
          fill={isBullish ? 'transparent' : color}
          stroke={color}
          strokeWidth={1}
        />
        {isBullish && (
          <rect
            x={x}
            y={y}
            width={width}
            height={bodyHeight}
            fill={color}
          />
        )}
      </g>
    );
  };

  useEffect(() => {
    fetchSignals();
    const interval = setInterval(fetchSignals, 60000); // Check every 1 min for better accuracy
    return () => clearInterval(interval);
  }, [activePair]);

  const diff = currentPrice - prevPrice;
  const isPositive = diff >= 0;
  const percentChange = prevPrice !== 0 ? (diff / prevPrice) * 100 : 0;

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white selection:bg-orange-500/30">
      {/* Navigation */}
      <nav className="border-b border-white/5 bg-black/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center">
              <Activity className="w-5 h-5 text-black" />
            </div>
            <span className="font-bold text-xl tracking-tight">AI SIGNALS</span>
          </div>
          
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-white/60">
            <button className="text-white">Dashboard</button>
            <button className="hover:text-white transition-colors">Strategiyalar</button>
            <button className="hover:text-white transition-colors">Bozor Tahlili</button>
            <button className="hover:text-white transition-colors">Ta'lim</button>
          </div>

          <div className="flex items-center gap-4">
            <button className="p-2 hover:bg-white/5 rounded-full transition-colors relative">
              <Bell className="w-5 h-5" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-orange-500 rounded-full border-2 border-[#0a0a0a]"></span>
            </button>
            <button className="hidden sm:block px-4 py-2 bg-white text-black text-sm font-bold rounded-lg hover:bg-orange-500 transition-colors">
              Premiumga O'tish
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-4xl font-bold tracking-tighter">{activePair}</h1>
              <div className={cn(
                "px-2 py-0.5 rounded text-xs font-bold",
                isPositive ? "bg-emerald-500/10 text-emerald-500" : "bg-red-500/10 text-red-500"
              )}>
                {isPositive ? '+' : ''}{diff.toFixed(activePair === 'XAU/USD' ? 2 : 4)} ({percentChange.toFixed(2)}%)
              </div>
            </div>
            <p className="text-white/40 text-sm">Oxirgi yangilanish: {lastUpdate.toLocaleTimeString()}</p>
          </div>

          <div className="flex bg-white/5 p-1 rounded-xl border border-white/5">
            <button 
              onClick={() => setActivePair('XAU/USD')}
              className={cn(
                "px-6 py-2 rounded-lg text-sm font-bold transition-all",
                activePair === 'XAU/USD' ? "bg-white text-black shadow-lg" : "text-white/60 hover:text-white"
              )}
            >
              XAU/USD
            </button>
            <button 
              onClick={() => setActivePair('EUR/USD')}
              className={cn(
                "px-6 py-2 rounded-lg text-sm font-bold transition-all",
                activePair === 'EUR/USD' ? "bg-white text-black shadow-lg" : "text-white/60 hover:text-white"
              )}
            >
              EUR/USD
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Chart and Market Info */}
          <div className="lg:col-span-2 space-y-8">
            {/* Chart Card */}
            <div className="bg-[#141414] border border-white/5 rounded-2xl p-6 overflow-hidden relative group">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2 px-3 py-1 bg-white/5 rounded-full border border-white/5">
                    <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                    <span className="text-xs font-bold text-white/60 uppercase tracking-wider">Live Market</span>
                  </div>
                  <div className="text-2xl font-mono font-bold tracking-tight">
                    {currentPrice.toFixed(activePair === 'XAU/USD' ? 2 : 4)}
                  </div>
                </div>
                <div className="flex gap-2">
                  {['1H', '4H', '1D', '1W'].map(tf => (
                    <button key={tf} className="px-3 py-1 text-xs font-bold text-white/40 hover:text-white transition-colors">
                      {tf}
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-[400px] w-full relative bg-[#0d0d0d] rounded-xl border border-white/5 p-2">
                {chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    <BarChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ffffff0a" vertical={true} />
                      <XAxis 
                        dataKey="time" 
                        stroke="#ffffff20" 
                        fontSize={10} 
                        tickLine={false} 
                        axisLine={false}
                        minTickGap={20}
                      />
                      <YAxis 
                        orientation="right"
                        stroke="#ffffff40" 
                        fontSize={10} 
                        tickLine={false} 
                        axisLine={false} 
                        domain={['auto', 'auto']}
                        tickFormatter={(val) => val.toFixed(activePair === 'XAU/USD' ? 1 : 4)}
                      />
                      <Tooltip 
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const data = payload[0].payload;
                            return (
                              <div className="bg-[#1a1a1a] border border-white/10 p-3 rounded-lg shadow-2xl text-[10px] font-mono">
                                <div className="text-white/40 mb-1">{data.time}</div>
                                <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                                  <span className="text-white/60 uppercase">Open:</span>
                                  <span className="text-white text-right">{data.open.toFixed(activePair === 'XAU/USD' ? 2 : 4)}</span>
                                  <span className="text-white/60 uppercase">High:</span>
                                  <span className="text-emerald-400 text-right">{data.high.toFixed(activePair === 'XAU/USD' ? 2 : 4)}</span>
                                  <span className="text-white/60 uppercase">Low:</span>
                                  <span className="text-red-400 text-right">{data.low.toFixed(activePair === 'XAU/USD' ? 2 : 4)}</span>
                                  <span className="text-white/60 uppercase">Close:</span>
                                  <span className="text-white text-right font-bold">{data.close.toFixed(activePair === 'XAU/USD' ? 2 : 4)}</span>
                                </div>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Bar
                        dataKey="body"
                        shape={<Candlestick />}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-white/20">
                    <RefreshCw className="w-8 h-8 animate-spin" />
                  </div>
                )}
              </div>
            </div>

            {/* Market Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: 'Volatility', value: 'High', icon: Zap, color: 'text-orange-500' },
                { label: 'Sentiment', value: '78% Bullish', icon: TrendingUp, color: 'text-emerald-500' },
                { label: 'Volume 24h', value: '$2.4B', icon: BarChart3, color: 'text-blue-500' },
                { label: 'Risk Level', value: 'Moderate', icon: Shield, color: 'text-yellow-500' },
              ].map((stat, i) => (
                <div key={i} className="bg-[#141414] border border-white/5 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <stat.icon className={cn("w-4 h-4", stat.color)} />
                    <span className="text-[10px] uppercase font-bold text-white/40 tracking-widest">{stat.label}</span>
                  </div>
                  <div className="text-lg font-bold">{stat.value}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: AI Signals */}
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Zap className="w-5 h-5 text-orange-500" />
                AI Signallar
              </h2>
              <button 
                onClick={fetchSignals}
                disabled={loading}
                className="p-2 hover:bg-white/5 rounded-lg transition-colors disabled:opacity-50"
              >
                <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
              </button>
            </div>

            <div className="space-y-4">
              <AnimatePresence mode="popLayout">
                {loading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="bg-[#141414] border border-white/5 rounded-2xl p-6 animate-pulse">
                      <div className="h-4 bg-white/5 rounded w-1/3 mb-4"></div>
                      <div className="h-8 bg-white/5 rounded w-1/2 mb-6"></div>
                      <div className="grid grid-cols-3 gap-4">
                        <div className="h-12 bg-white/5 rounded"></div>
                        <div className="h-12 bg-white/5 rounded"></div>
                        <div className="h-12 bg-white/5 rounded"></div>
                      </div>
                    </div>
                  ))
                ) : signals.length > 0 ? (
                  signals.map((signal, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.1 }}
                      className="group bg-[#141414] border border-white/5 rounded-2xl p-6 hover:border-orange-500/30 transition-all relative overflow-hidden"
                    >
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <span className={cn(
                            "px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-tighter",
                            signal.type === 'BUY' ? "bg-emerald-500 text-black" : "bg-red-500 text-white"
                          )}>
                            {signal.type}
                          </span>
                          <span className="text-xs font-bold text-white/40">{signal.strategy}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-white/20" />
                          <span className="text-[10px] text-white/20">{signal.timestamp}</span>
                        </div>
                      </div>

                      <div className="flex items-end justify-between mb-6">
                        <div>
                          <div className="text-[10px] uppercase font-bold text-white/40 tracking-widest mb-1">Entry Price</div>
                          <div className="text-2xl font-mono font-bold">{signal.entry.toFixed(activePair === 'XAU/USD' ? 2 : 4)}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-[10px] uppercase font-bold text-white/40 tracking-widest mb-1">Confidence</div>
                          <div className="text-lg font-bold text-orange-500">{signal.confidence}%</div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 mb-6">
                        <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-xl p-3">
                          <div className="text-[10px] uppercase font-bold text-emerald-500/60 tracking-widest mb-1">Take Profit</div>
                          <div className="text-sm font-mono font-bold text-emerald-500">{signal.tp.toFixed(activePair === 'XAU/USD' ? 2 : 4)}</div>
                        </div>
                        <div className="bg-red-500/5 border border-red-500/10 rounded-xl p-3">
                          <div className="text-[10px] uppercase font-bold text-red-500/60 tracking-widest mb-1">Stop Loss</div>
                          <div className="text-sm font-mono font-bold text-red-500">{signal.sl.toFixed(activePair === 'XAU/USD' ? 2 : 4)}</div>
                        </div>
                      </div>

                      <div className="text-xs text-white/60 leading-relaxed border-t border-white/5 pt-4">
                        <p className="line-clamp-2 italic">"{signal.reasoning}"</p>
                      </div>

                      <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/5 blur-3xl rounded-full -mr-16 -mt-16 group-hover:bg-orange-500/10 transition-colors"></div>
                    </motion.div>
                  ))
                ) : (
                  <div className="text-center py-12 bg-[#141414] border border-dashed border-white/10 rounded-2xl">
                    <Activity className="w-12 h-12 text-white/10 mx-auto mb-4" />
                    <p className="text-white/40 text-sm">Signallar topilmadi. Qayta urinib ko'ring.</p>
                  </div>
                )}
              </AnimatePresence>
            </div>

            {/* Strategy Info */}
            <div className="bg-orange-500/10 border border-orange-500/20 rounded-2xl p-6">
              <h3 className="text-sm font-bold text-orange-500 mb-2 flex items-center gap-2">
                <Shield className="w-4 h-4" />
                Xavfsizlik bo'yicha maslahat
              </h3>
              <p className="text-xs text-white/60 leading-relaxed">
                Har doim risk menejmentga amal qiling. Bir savdoda balansingizning 1-2% dan ko'pini xavf ostiga qo'ymang. Signallar faqat tavsiyaviy xarakterga ega.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/5 mt-20 py-12 bg-black/50">
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-4 gap-12">
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center gap-2 mb-6">
              <div className="w-6 h-6 bg-orange-500 rounded flex items-center justify-center">
                <Activity className="w-4 h-4 text-black" />
              </div>
              <span className="font-bold tracking-tight">AI SIGNALS</span>
            </div>
            <p className="text-white/40 text-sm max-w-sm leading-relaxed">
              Bizning sun'iy intellektimiz millionlab ma'lumotlarni tahlil qilib, sizga eng aniq trading signallarini taqdim etadi. Oltin va Forex bozorlarida muvaffaqiyatga erishing.
            </p>
          </div>
          
          <div>
            <h4 className="font-bold text-sm mb-6 uppercase tracking-widest">Resurslar</h4>
            <ul className="space-y-4 text-sm text-white/40">
              <li><a href="#" className="hover:text-white transition-colors">Bozor sharhi</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Strategiyalar</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Video darslar</a></li>
              <li><a href="#" className="hover:text-white transition-colors">FAQ</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-sm mb-6 uppercase tracking-widest">Bog'lanish</h4>
            <ul className="space-y-4 text-sm text-white/40">
              <li><a href="#" className="hover:text-white transition-colors">Telegram Kanal</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Support Bot</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Email</a></li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 mt-12 pt-8 border-t border-white/5 text-center text-[10px] text-white/20 uppercase tracking-[0.2em]">
          © 2024 AI SIGNALS TRADING SYSTEM. BARCHA HUQUQLAR HIMOAYALANGAN.
        </div>
      </footer>
    </div>
  );
}
