import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, Area, AreaChart } from 'recharts';
import { TrendingUp, Eye, Activity, Users, Calendar } from 'lucide-react';

// Sample data for Visual Acuity trend
const visualAcuityData = [
  { date: 'Jan 2025', od: 1.0, os: 0.67, odText: '6/6', osText: '6/9' },
  { date: 'Feb 2025', od: 1.0, os: 0.67, odText: '6/6', osText: '6/9' },
  { date: 'Mar 2025', od: 1.0, os: 0.5, odText: '6/6', osText: '6/12' },
  { date: 'Apr 2025', od: 1.0, os: 0.5, odText: '6/6', osText: '6/12' },
  { date: 'May 2025', od: 0.67, os: 0.5, odText: '6/9', osText: '6/12' },
  { date: 'Jun 2025', od: 0.67, os: 0.33, odText: '6/9', osText: '6/18' },
  { date: 'Jul 2025', od: 1.0, os: 0.33, odText: '6/6', osText: '6/18' },
  { date: 'Aug 2025', od: 1.0, os: 0.33, odText: '6/6', osText: '6/18' },
  { date: 'Sep 2025', od: 1.0, os: 0.5, odText: '6/6', osText: '6/12' },
  { date: 'Oct 2025', od: 1.0, os: 0.67, odText: '6/6', osText: '6/9' }
];

// Sample data for IOP trend
const iopData = [
  { date: 'Jan', od: 16, os: 18 },
  { date: 'Feb', od: 17, os: 19 },
  { date: 'Mar', od: 18, os: 21 },
  { date: 'Apr', od: 19, os: 22 },
  { date: 'May', od: 18, os: 23 },
  { date: 'Jun', od: 17, os: 22 },
  { date: 'Jul', od: 16, os: 21 },
  { date: 'Aug', od: 15, os: 19 },
  { date: 'Sep', od: 15, os: 18 },
  { date: 'Oct', od: 14, os: 17 }
];

// Sample data for Patient Visits
const patientVisitsData = [
  { month: 'Jan', visits: 45, newPatients: 12 },
  { month: 'Feb', visits: 52, newPatients: 15 },
  { month: 'Mar', visits: 48, newPatients: 10 },
  { month: 'Apr', visits: 61, newPatients: 18 },
  { month: 'May', visits: 55, newPatients: 14 },
  { month: 'Jun', visits: 67, newPatients: 20 },
  { month: 'Jul', visits: 59, newPatients: 16 },
  { month: 'Aug', visits: 72, newPatients: 22 },
  { month: 'Sep', visits: 64, newPatients: 19 },
  { month: 'Oct', visits: 58, newPatients: 17 }
];

// Sample data for Diagnosis Distribution
const diagnosisData = [
  { condition: 'Cataract', count: 45 },
  { condition: 'Glaucoma', count: 32 },
  { condition: 'Diabetic Retinopathy', count: 28 },
  { condition: 'AMD', count: 18 },
  { condition: 'Refractive Error', count: 67 },
  { condition: 'Dry Eye', count: 52 }
];

// Sample data for Cup/Disc Ratio trend
const cupDiscData = [
  { date: 'Jan', od: 0.3, os: 0.3 },
  { date: 'Mar', od: 0.3, os: 0.35 },
  { date: 'May', od: 0.35, os: 0.4 },
  { date: 'Jul', od: 0.35, os: 0.4 },
  { date: 'Sep', od: 0.35, os: 0.45 },
  { date: 'Oct', od: 0.3, os: 0.4 }
];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[#1a1a1a] border border-[#D4A574] rounded-lg p-3 shadow-lg shadow-[#D4A574]/20">
        <p className="text-[#D4A574] text-xs mb-1">{label}</p>
        {payload.map((entry: any, index: number) => (
          <p key={index} className="text-white text-xs">
            {entry.name}: <span className="text-[#D4A574]">{entry.value}</span>
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export function AnalyticsView() {
  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-6">
        <div className="bg-[#121212] border border-[#2a2a2a] rounded-lg p-4 shadow-lg shadow-[#D4A574]/10">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-[#D4A574] bg-opacity-20 flex items-center justify-center">
              <Users className="w-5 h-5 text-[#D4A574]" />
            </div>
            <div>
              <p className="text-[#8B8B8B] text-xs">Total Patients</p>
              <p className="text-white text-xl">1,247</p>
            </div>
          </div>
          <div className="flex items-center gap-1 text-xs">
            <TrendingUp className="w-3 h-3 text-[#4CAF50]" />
            <span className="text-[#4CAF50]">+12%</span>
            <span className="text-[#8B8B8B]">vs last month</span>
          </div>
        </div>

        <div className="bg-[#121212] border border-[#2a2a2a] rounded-lg p-4 shadow-lg shadow-[#D4A574]/10">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-[#D4A574] bg-opacity-20 flex items-center justify-center">
              <Calendar className="w-5 h-5 text-[#D4A574]" />
            </div>
            <div>
              <p className="text-[#8B8B8B] text-xs">Monthly Visits</p>
              <p className="text-white text-xl">58</p>
            </div>
          </div>
          <div className="flex items-center gap-1 text-xs">
            <TrendingUp className="w-3 h-3 text-[#4CAF50]" />
            <span className="text-[#4CAF50]">+8%</span>
            <span className="text-[#8B8B8B]">vs last month</span>
          </div>
        </div>

        <div className="bg-[#121212] border border-[#2a2a2a] rounded-lg p-4 shadow-lg shadow-[#D4A574]/10">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-[#D4A574] bg-opacity-20 flex items-center justify-center">
              <Eye className="w-5 h-5 text-[#D4A574]" />
            </div>
            <div>
              <p className="text-[#8B8B8B] text-xs">Avg IOP (OD)</p>
              <p className="text-white text-xl">16 mmHg</p>
            </div>
          </div>
          <div className="flex items-center gap-1 text-xs">
            <span className="text-[#4CAF50]">Normal</span>
            <span className="text-[#8B8B8B]">Range: 10-21</span>
          </div>
        </div>

        <div className="bg-[#121212] border border-[#2a2a2a] rounded-lg p-4 shadow-lg shadow-[#D4A574]/10">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-[#D4A574] bg-opacity-20 flex items-center justify-center">
              <Activity className="w-5 h-5 text-[#D4A574]" />
            </div>
            <div>
              <p className="text-[#8B8B8B] text-xs">Procedures Done</p>
              <p className="text-white text-xl">23</p>
            </div>
          </div>
          <div className="flex items-center gap-1 text-xs">
            <TrendingUp className="w-3 h-3 text-[#4CAF50]" />
            <span className="text-[#4CAF50]">+15%</span>
            <span className="text-[#8B8B8B]">vs last month</span>
          </div>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-2 gap-6">
        {/* IOP Trend Chart */}
        <div className="bg-[#121212] border border-[#2a2a2a] rounded-lg p-6 shadow-lg shadow-[#D4A574]/10">
          <div className="flex items-center gap-2 mb-4">
            <Activity className="w-5 h-5 text-[#D4A574]" />
            <h3 className="text-white">Intraocular Pressure (IOP) Trend</h3>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={iopData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
              <XAxis 
                dataKey="date" 
                stroke="#8B8B8B" 
                style={{ fontSize: '11px' }}
              />
              <YAxis 
                stroke="#8B8B8B" 
                style={{ fontSize: '11px' }}
                domain={[0, 30]}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend 
                wrapperStyle={{ fontSize: '11px' }}
                iconType="circle"
              />
              <Line 
                type="monotone" 
                dataKey="od" 
                stroke="#D4A574" 
                strokeWidth={2}
                name="OD (Right Eye)"
                dot={{ fill: '#D4A574', r: 4 }}
              />
              <Line 
                type="monotone" 
                dataKey="os" 
                stroke="#EF4444" 
                strokeWidth={2}
                name="OS (Left Eye)"
                dot={{ fill: '#EF4444', r: 4 }}
              />
              {/* Reference line for high IOP */}
              <Line 
                type="monotone" 
                dataKey={() => 21} 
                stroke="#FFA726" 
                strokeWidth={1}
                strokeDasharray="5 5"
                name="Upper Normal (21)"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
          <p className="text-[#8B8B8B] text-xs mt-2">Note: Values above 21 mmHg (orange line) require attention</p>
        </div>

        {/* Patient Visits Chart */}
        <div className="bg-[#121212] border border-[#2a2a2a] rounded-lg p-6 shadow-lg shadow-[#D4A574]/10">
          <div className="flex items-center gap-2 mb-4">
            <Users className="w-5 h-5 text-[#D4A574]" />
            <h3 className="text-white">Patient Visits & New Patients</h3>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={patientVisitsData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
              <XAxis 
                dataKey="month" 
                stroke="#8B8B8B" 
                style={{ fontSize: '11px' }}
              />
              <YAxis 
                stroke="#8B8B8B" 
                style={{ fontSize: '11px' }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend 
                wrapperStyle={{ fontSize: '11px' }}
                iconType="circle"
              />
              <Bar 
                dataKey="visits" 
                fill="#D4A574" 
                name="Total Visits"
                radius={[4, 4, 0, 0]}
              />
              <Bar 
                dataKey="newPatients" 
                fill="#4CAF50" 
                name="New Patients"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-2 gap-6">
        {/* Cup to Disc Ratio Trend */}
        <div className="bg-[#121212] border border-[#2a2a2a] rounded-lg p-6 shadow-lg shadow-[#D4A574]/10">
          <div className="flex items-center gap-2 mb-4">
            <Eye className="w-5 h-5 text-[#D4A574]" />
            <h3 className="text-white">Cup/Disc Ratio Trend</h3>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={cupDiscData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
              <XAxis 
                dataKey="date" 
                stroke="#8B8B8B" 
                style={{ fontSize: '11px' }}
              />
              <YAxis 
                stroke="#8B8B8B" 
                style={{ fontSize: '11px' }}
                domain={[0, 0.8]}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend 
                wrapperStyle={{ fontSize: '11px' }}
                iconType="circle"
              />
              <Area 
                type="monotone" 
                dataKey="od" 
                stroke="#D4A574" 
                fill="#D4A574"
                fillOpacity={0.3}
                name="OD (Right Eye)"
              />
              <Area 
                type="monotone" 
                dataKey="os" 
                stroke="#EF4444" 
                fill="#EF4444"
                fillOpacity={0.3}
                name="OS (Left Eye)"
              />
            </AreaChart>
          </ResponsiveContainer>
          <p className="text-[#8B8B8B] text-xs mt-2">Monitoring for glaucoma progression (normal &lt; 0.5)</p>
        </div>

        {/* Diagnosis Distribution */}
        <div className="bg-[#121212] border border-[#2a2a2a] rounded-lg p-6 shadow-lg shadow-[#D4A574]/10">
          <div className="flex items-center gap-2 mb-4">
            <Activity className="w-5 h-5 text-[#D4A574]" />
            <h3 className="text-white">Common Diagnoses (2025)</h3>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={diagnosisData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
              <XAxis 
                type="number" 
                stroke="#8B8B8B" 
                style={{ fontSize: '11px' }}
              />
              <YAxis 
                type="category" 
                dataKey="condition" 
                stroke="#8B8B8B" 
                style={{ fontSize: '11px' }}
                width={130}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar 
                dataKey="count" 
                fill="#D4A574" 
                name="Patients"
                radius={[0, 4, 4, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Visual Acuity Table */}
      <div className="bg-[#121212] border border-[#2a2a2a] rounded-lg p-6 shadow-lg shadow-[#D4A574]/10">
        <div className="flex items-center gap-2 mb-4">
          <Eye className="w-5 h-5 text-[#D4A574]" />
          <h3 className="text-white">Visual Acuity History</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#D4A574] bg-opacity-20">
                <th className="text-left p-3 text-[#8B8B8B] border-r border-[#2a2a2a]">Date</th>
                <th className="text-center p-3 text-[#8B8B8B] border-r border-[#2a2a2a]">OD (Right Eye)</th>
                <th className="text-center p-3 text-[#8B8B8B] border-r border-[#2a2a2a]">OS (Left Eye)</th>
                <th className="text-center p-3 text-[#8B8B8B]">Status</th>
              </tr>
            </thead>
            <tbody>
              {visualAcuityData.slice().reverse().map((entry, index) => (
                <tr key={index} className={index % 2 === 0 ? 'bg-[#1a1a1a]' : 'bg-[#0a0a0a]'}>
                  <td className="p-3 text-white border-r border-[#2a2a2a]">{entry.date}</td>
                  <td className="p-3 text-center text-white border-r border-[#2a2a2a]">{entry.odText}</td>
                  <td className="p-3 text-center text-white border-r border-[#2a2a2a]">{entry.osText}</td>
                  <td className="p-3 text-center">
                    <span className={`px-2 py-0.5 rounded ${
                      entry.os >= 0.67 ? 'bg-[#4CAF50] bg-opacity-30 text-[#4CAF50]' : 
                      entry.os >= 0.33 ? 'bg-[#FFA726] bg-opacity-30 text-[#FFA726]' :
                      'bg-[#EF4444] bg-opacity-30 text-[#EF4444]'
                    }`}>
                      {entry.os >= 0.67 ? 'Good' : entry.os >= 0.33 ? 'Fair' : 'Poor'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}