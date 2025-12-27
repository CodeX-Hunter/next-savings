import React, { useEffect, useState } from "react";
import axios from "axios";
import { format } from "date-fns";
import {
  TrendingUp,
  Users,
  Calendar,
  AlertTriangle,
  CheckCircle,
  RefreshCcw,
  X,
  History,
  Wallet,
  Target,
  BarChart3,
  CreditCard,
  MoreVertical,
  PiggyBank,
} from "lucide-react";

const API_URL = `${import.meta.env.VITE_API_URL}/api`;

const formatMoney = (amount) =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);

const Dashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedMember, setSelectedMember] = useState(null);
  const [memberHistory, setMemberHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [expandedMember, setExpandedMember] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get(`${API_URL}/dashboard`);
      setData(res.data);
    } catch (err) {
      setError("Unable to connect to server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleShowHistory = async (member) => {
    setSelectedMember(member);
    setHistoryLoading(true);
    try {
      const res = await axios.get(`${API_URL}/history/${member._id}`);
      setMemberHistory(res.data);
    } catch (err) {
      console.error("Failed to load history");
    } finally {
      setHistoryLoading(false);
    }
  };

  const toggleMemberExpanded = (memberId) => {
    setExpandedMember(expandedMember === memberId ? null : memberId);
  };

  if (loading)
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-4">
        <div className="relative">
          <div className="w-14 h-14 border-3 border-emerald-100 rounded-full animate-spin border-t-emerald-600"></div>
          <div className="absolute inset-0 flex items-center justify-center">
            <PiggyBank className="text-emerald-600" size={22} />
          </div>
        </div>
        <p className="mt-3 text-gray-600 font-medium text-center text-sm">
          Loading data...
        </p>
      </div>
    );

  if (error)
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-4">
        <div className="bg-red-50 p-5 rounded-2xl border border-red-100 w-full max-w-md text-center">
          <AlertTriangle className="text-red-600 mx-auto mb-3" size={40} />
          <h3 className="text-base font-bold text-gray-800 mb-2">
            Connection Error
          </h3>
          <p className="text-gray-600 text-sm mb-4">{error}</p>
          <button
            onClick={fetchData}
            className="bg-gradient-to-r from-red-600 to-orange-500 text-white px-5 py-2.5 rounded-xl font-semibold hover:shadow-lg transition-all flex items-center justify-center gap-2 w-full text-sm"
          >
            <RefreshCcw size={16} />
            Retry Connection
          </button>
        </div>
      </div>
    );

  if (!data) return null;

  return (
    <div className="space-y-3">
      {/* Header - Mobile Optimized */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-emerald-100 rounded-lg">
            <PiggyBank className="text-emerald-600" size={18} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-800">Next Savings</h1>
            <p className="text-gray-500 text-xs mt-0.5">
              Financial overview for 2026
            </p>
          </div>
        </div>
        <button
          onClick={fetchData}
          className="flex items-center justify-center gap-1.5 bg-white text-gray-700 px-3 py-2.5 rounded-lg border border-gray-200 hover:border-emerald-300 hover:bg-emerald-50 transition-all font-medium w-full md:w-auto md:self-start text-sm"
        >
          <RefreshCcw size={16} />
          Refresh
        </button>
      </div>

      {/* Stats Grid - Stack on Mobile */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
        <StatCard
          icon={<Wallet className="text-emerald-600" size={18} />}
          title="Total Fund"
          value={formatMoney(data.stats.totalCollected)}
          trend="+12.5%"
          bg="bg-emerald-50"
          border="border-emerald-100"
        />
        <StatCard
          icon={<AlertTriangle className="text-rose-600" size={18} />}
          title="Outstanding"
          value={formatMoney(data.stats.totalDue)}
          trend="Due"
          bg="bg-rose-50"
          border="border-rose-100"
        />
        <StatCard
          icon={<Target className="text-blue-600" size={18} />}
          title="Weeks Passed"
          value={`${data.stats.fridaysPassed} Weeks`}
          sub={
            <>
              Target Per Person:{" "}
              <span style={{ color: "green", fontWeight: "bold" }}>
                {formatMoney(data.stats.targetPerPerson)}
              </span>
              , Total Fund Target:{" "}
              <span style={{ color: "blue", fontWeight: "bold" }}>
                {formatMoney(data.stats.targetPerPerson * data.members.length)}
              </span>
            </>
          }
          bg="bg-blue-50"
          border="border-blue-100"
        />
        <StatCard
          icon={<Users className="text-purple-600" size={18} />}
          title="Members"
          value={data.members.length}
          trend="Active"
          bg="bg-purple-50"
          border="border-purple-100"
        />
      </div>

      {/* Members List - Mobile Optimized */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-3 border-b border-gray-100">
          <h2 className="text-base font-bold text-gray-800 flex items-center gap-1.5">
            <BarChart3 size={16} className="text-emerald-600" />
            Member Status
          </h2>
          <p className="text-gray-500 text-xs mt-0.5">
            {data.members.length} total members
          </p>
        </div>

        {/* Mobile Member Cards */}
        <div className="md:hidden divide-y divide-gray-100">
          {data.members.map((member) => (
            <div
              key={member._id}
              className="p-3 hover:bg-gray-50 transition-colors"
              onClick={() => handleShowHistory(member)}
            >
              <div className="flex justify-between items-start cursor-pointer">
                <div className="flex items-start gap-2.5">
                  <div className="w-10 h-10 bg-gradient-to-br from-emerald-100 to-teal-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <span className="font-bold text-emerald-700 text-base">
                      {member.name.charAt(0)}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-gray-800 text-sm truncate">
                      {member.name}
                    </h3>
                    <p className="text-emerald-600 font-bold text-xs mt-1">
                      Paid: {formatMoney(member.totalPaid)}
                    </p>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      <span className="bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded text-[10px] font-bold">
                        {member.paidWeeks}/{data.stats.fridaysPassed} w
                      </span>
                      {member.dueAmount > 0 ? (
                        <span className="text-rose-600 text-[10px] font-bold bg-rose-50 px-1.5 py-0.5 rounded">
                          Due: {formatMoney(member.dueAmount)}
                        </span>
                      ) : member.advanceAmount > 0 ? (
                        <span className="text-purple-600 text-[10px] font-bold bg-purple-50 px-1.5 py-0.5 rounded">
                          Adv: {formatMoney(member.advanceAmount)}
                        </span>
                      ) : (
                        <span className="text-emerald-600 text-[10px] font-bold bg-emerald-50 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                          <CheckCircle size={9} />
                          Clear
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                {/* Removed the 3-dot menu button */}
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table (Hidden on Mobile) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="p-3 pl-4 text-left text-xs font-semibold text-gray-500 uppercase">
                  Member
                </th>
                <th className="p-3 text-left text-xs font-semibold text-gray-500 uppercase">
                  Paid
                </th>
                <th className="p-3 text-center text-xs font-semibold text-gray-500 uppercase">
                  Weeks
                </th>
                <th className="p-3 pr-4 text-right text-xs font-semibold text-gray-500 uppercase">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.members.map((member) => (
                <tr
                  key={member._id}
                  className="hover:bg-emerald-50/30 transition-colors cursor-pointer"
                  onClick={() => handleShowHistory(member)}
                >
                  <td className="p-3 pl-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 bg-gradient-to-br from-emerald-100 to-teal-100 rounded-lg flex items-center justify-center">
                        <span className="font-bold text-emerald-700 text-sm">
                          {member.name.charAt(0)}
                        </span>
                      </div>
                      <div>
                        <p className="font-semibold text-gray-800 text-sm">
                          {member.name}
                        </p>
                        <p className="text-gray-400 text-[10px]">
                          Click for history
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="p-3">
                    <div className="font-bold text-gray-800 text-sm">
                      {formatMoney(member.totalPaid)}
                    </div>
                  </td>
                  <td className="p-3">
                    <div className="flex flex-col items-center">
                      <div className="bg-gray-100 text-gray-800 px-2 py-1 rounded text-xs font-bold">
                        {member.paidWeeks} / {data.stats.fridaysPassed}
                      </div>
                      <div className="w-20 h-1 bg-gray-200 rounded-full mt-1.5 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-emerald-500 to-teal-600 rounded-full"
                          style={{
                            width: `${
                              (member.paidWeeks / data.stats.fridaysPassed) *
                              100
                            }%`,
                          }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="p-3 pr-4 text-right">
                    {member.dueAmount > 0 ? (
                      <span className="inline-flex items-center gap-1 bg-gradient-to-r from-rose-50 to-pink-50 text-rose-700 px-2.5 py-1 rounded-full text-xs font-semibold border border-rose-200">
                        <AlertTriangle size={12} />
                        Due: {formatMoney(member.dueAmount)}
                      </span>
                    ) : member.advanceAmount > 0 ? (
                      <span className="inline-flex items-center gap-1 bg-gradient-to-r from-purple-50 to-violet-50 text-purple-700 px-2.5 py-1 rounded-full text-xs font-semibold border border-purple-200">
                        <TrendingUp size={12} />
                        Adv: {formatMoney(member.advanceAmount)}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 bg-gradient-to-r from-emerald-50 to-teal-50 text-emerald-700 px-2.5 py-1 rounded-full text-xs font-semibold border border-emerald-200">
                        <CheckCircle size={12} />
                        Clear
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Table Footer */}
        <div className="p-3 border-t border-gray-100 bg-gray-50">
          <p className="text-xs text-gray-500 text-center">
            Updated: {format(new Date(), "MMM dd, h:mm a")}
          </p>
        </div>
      </div>

      {/* History Modal */}
      {selectedMember && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center p-3 z-50">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[85vh] animate-in slide-in-from-bottom-10">
            <div className="p-3 border-b bg-gradient-to-r from-emerald-50 to-teal-50 flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <div className="relative w-9 h-9 bg-gradient-to-br from-emerald-600 to-teal-600 rounded-lg flex items-center justify-center">
                  <span className="font-bold text-white text-sm">
                    {selectedMember.name.charAt(0)}
                  </span>
                  {/* Mini circle with total transaction count */}
                  <div className="absolute -top-1 -right-1 w-5 h-5 bg-white rounded-full flex items-center justify-center border-2 border-emerald-600 shadow-sm">
                    <span className="text-emerald-600 text-[8px] font-bold">
                      {memberHistory.length}
                    </span>
                  </div>
                </div>
                <div>
                  <h3 className="font-bold text-gray-800 text-sm">
                    {selectedMember.name}
                  </h3>
                  <p className="text-gray-500 text-xs">Payment History</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedMember(null)}
                className="p-1.5 hover:bg-white rounded-full transition"
              >
                <X size={18} className="text-gray-500" />
              </button>
            </div>

            <div className="overflow-y-auto p-3 space-y-2">
              {historyLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin inline-block w-7 h-7 border-2 border-emerald-600 border-t-transparent rounded-full"></div>
                  <p className="text-gray-500 text-sm mt-2">Loading...</p>
                </div>
              ) : memberHistory.length === 0 ? (
                <div className="text-center py-8">
                  <History className="mx-auto text-gray-300 mb-2" size={40} />
                  <p className="text-gray-400 text-sm">No transactions</p>
                </div>
              ) : (
                memberHistory.map((tx) => (
                  <div
                    key={tx._id}
                    className="flex justify-between items-center p-2.5 bg-white border border-gray-100 rounded-lg"
                  >
                    <div className="flex items-center gap-2">
                      <div className="bg-emerald-50 p-1.5 rounded">
                        <CreditCard className="text-emerald-600" size={16} />
                      </div>
                      <div>
                        <p className="font-bold text-gray-800 text-sm">
                          {tx.amount} BDT
                        </p>
                        <p className="text-gray-400 text-[10px]">
                          {format(new Date(tx.date), "dd MMM • h:mm a")}
                        </p>
                      </div>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-gray-600 bg-gray-100 px-1.5 py-0.5 rounded">
                        {tx.method}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const StatCard = ({ icon, title, value, sub, trend, bg, border }) => (
  <div className={`${bg} border ${border} rounded-lg p-3`}>
    <div className="flex justify-between items-start">
      <div className="p-1.5 bg-white rounded">{icon}</div>
      {trend && (
        <span
          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
            trend.includes("Due")
              ? "bg-rose-100 text-rose-700"
              : trend.includes("%")
              ? "bg-emerald-100 text-emerald-700"
              : "bg-blue-100 text-blue-700"
          }`}
        >
          {trend}
        </span>
      )}
    </div>
    <div className="mt-1.5">
      <p className="text-[10px] text-gray-500 font-medium">{title}</p>
      <p className="text-base font-bold text-gray-800 mt-0.5">{value}</p>
      {sub && <p className="text-[10px] text-gray-500 mt-0.5">{sub}</p>}
    </div>
  </div>
);

export default Dashboard;
