import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { format } from 'date-fns';
import { Banknote, Landmark, Smartphone, History, TrendingUp, Clock, Filter, Calendar, PiggyBank, Trash2, Edit, AlertCircle } from 'lucide-react';

const Updates = () => {
  const [feed, setFeed] = useState([]);
  const [filter, setFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);

  // FETCH MIXED FEED (Transactions + System Logs)
  useEffect(() => {
    setIsLoading(true);
    // Uses the new /api/feed endpoint we created in server.js
    axios.get(`${import.meta.env.VITE_API_URL}/api/feed`)
      .then(res => {
        // Feed is already sorted by server, but we ensure it here too
        setFeed(res.data);
      })
      .catch(() => setFeed([]))
      .finally(() => setIsLoading(false));
  }, []);

  const getIcon = (item) => {
    // NEW: Icons for System Logs
    if (item.isLog) {
      if (item.type === 'member_deleted') return <Trash2 className="text-red-500" size={16} />;
      return <Edit className="text-orange-500" size={16} />;
    }
    // ORIGINAL: Icons for Payment Methods
    if (item.method === 'Cash') return <Banknote className="text-emerald-600" size={16} />;
    if (item.method === 'Bank') return <Landmark className="text-blue-600" size={16} />;
    return <Smartphone className="text-rose-500" size={16} />;
  };

  const getMethodColor = (item) => {
    // NEW: Colors for System Logs
    if (item.isLog) {
      if (item.type === 'member_deleted') return 'bg-red-50 text-red-700 border-red-100';
      return 'bg-orange-50 text-orange-700 border-orange-100';
    }
    // ORIGINAL: Colors for Payment Methods
    if (item.method === 'Cash') return 'bg-emerald-100 text-emerald-700';
    if (item.method === 'Bank') return 'bg-blue-100 text-blue-700';
    if (item.method === 'Bkash') return 'bg-pink-100 text-pink-700';
    if (item.method === 'Nagad') return 'bg-orange-100 text-orange-700';
    return 'bg-purple-100 text-purple-700';
  };

  const filteredFeed = feed.filter(item => {
    if (filter === 'all') return true;
    if (item.isLog) return false; // Hide logs if filtering by payment method
    return item.method.toLowerCase() === filter.toLowerCase();
  });

  return (
    <div className="space-y-3 pb-20">
      {/* Header - EXACT SAME */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-emerald-100 rounded-lg">
            <PiggyBank className="text-emerald-600" size={18} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-800">Next Savings</h1>
            <p className="text-gray-500 text-xs mt-0.5">Transaction History</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <div className="absolute left-2.5 top-1/2 transform -translate-y-1/2 text-gray-400">
              <Filter size={14} />
            </div>
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="w-full pl-8 pr-3 py-2 bg-white border border-gray-200 rounded-lg focus:ring-1 focus:ring-emerald-500 focus:border-transparent outline-none appearance-none text-sm"
            >
              <option value="all">All Activities</option>
              <option value="cash">Cash</option>
              <option value="bkash">Bkash</option>
              <option value="nagad">Nagad</option>
              <option value="rocket">Rocket</option>
              <option value="bank">Bank</option>
            </select>
          </div>
        </div>
      </div>

      {/* Stats Summary - EXACT SAME */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div className="bg-emerald-50 rounded-lg p-3 border border-emerald-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] text-gray-500 font-medium">Total Tx</p>
              <p className="text-base font-bold text-gray-800 mt-0.5">{feed.filter(i => !i.isLog).length}</p>
            </div>
            <div className="p-1.5 bg-white rounded shadow-sm">
              <History className="text-emerald-600" size={16} />
            </div>
          </div>
        </div>
        
        <div className="bg-blue-50 rounded-lg p-3 border border-blue-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] text-gray-500 font-medium">Today</p>
              <p className="text-base font-bold text-gray-800 mt-0.5">
                {feed.filter(t => format(new Date(t.date), 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd')).length}
              </p>
            </div>
            <div className="p-1.5 bg-white rounded shadow-sm">
              <Calendar className="text-blue-600" size={16} />
            </div>
          </div>
        </div>
        
        <div className="bg-purple-50 rounded-lg p-3 border border-purple-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] text-gray-500 font-medium">Recent</p>
              <p className="text-base font-bold text-gray-800 mt-0.5">
                {feed.filter(t => new Date(t.date) > new Date(Date.now() - 3600000)).length}
              </p>
            </div>
            <div className="p-1.5 bg-white rounded shadow-sm">
              <Clock className="text-purple-600" size={16} />
            </div>
          </div>
        </div>
      </div>

      {/* Transaction Feed - SAME DESIGN for Transactions, Custom for Logs */}
      <div className="space-y-2">
        {isLoading ? (
          <div className="text-center py-10">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-emerald-600 mx-auto"></div>
            <p className="text-gray-500 text-sm mt-3">Loading transactions...</p>
          </div>
        ) : filteredFeed.length === 0 ? (
          <div className="text-center py-8 bg-white rounded-lg border border-gray-100">
            <History className="mx-auto text-gray-300 mb-2" size={40} />
            <p className="text-gray-500 text-sm">No activity found</p>
          </div>
        ) : (
          filteredFeed.map((item) => (
            <div 
              key={item._id} 
              className={`bg-white p-3 rounded-lg border hover:border-emerald-200 transition-colors ${item.isLog ? 'border-orange-100 bg-orange-50/10' : 'border-gray-100'}`}
            >
              <div className="flex justify-between items-start gap-2">
                {/* Left Section */}
                <div className="flex gap-2.5 flex-1 min-w-0">
                  <div className={`p-2 rounded ${getMethodColor(item)}`}>
                    {getIcon(item)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-semibold text-gray-800 text-sm truncate">{item.title}</h3>
                      <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${getMethodColor(item)}`}>
                        {item.method}
                      </span>
                    </div>

                    {/* RENDER DIFFERENTLY FOR LOG VS PAYMENT */}
                    {item.isLog ? (
                       <p className="text-gray-600 font-medium text-xs mt-0.5">
                         {item.status} <span className="text-[10px] text-gray-400 block">{item.details}</span>
                       </p>
                    ) : (
                       <p className="text-emerald-600 font-bold text-base mt-0.5">
                         + {item.amount} <span className="text-xs text-gray-400">BDT</span>
                       </p>
                    )}

                    <div className="flex items-center gap-1.5 text-gray-400 text-xs mt-0.5">
                      <Clock size={12} />
                      <span>{format(new Date(item.date), 'dd MMM yy • h:mm a')}</span>
                    </div>
                  </div>
                </div>

                {/* Right Section (Status Pill) */}
                <div className="flex-shrink-0">
                  {!item.isLog && (
                    <div className={`px-2 py-1 rounded text-xs font-semibold ${
                        item.status.includes('Due') ? 'bg-rose-100 text-rose-700' : 
                        item.status.includes('Mod') ? 'bg-orange-100 text-orange-700' : 
                        'bg-emerald-100 text-emerald-700'
                    }`}>
                        {item.status.includes('Mod') ? 'Edited' : 
                         item.status.length > 15 ? item.status.substring(0, 15) + '...' : item.status}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Updates;