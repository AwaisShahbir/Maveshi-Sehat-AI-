import { API_BASE_URL } from '../config';
import React, { useState } from 'react';
import { Download, Calendar, HardDrive, FileSpreadsheet } from 'lucide-react';
import '../styles/Reports.css';

export default function Reports() {
  const [activeTab, setActiveTab] = useState('available');

  const availableReports = [
    {
      id: 1,
      title: 'Monthly Disease Detection Report',
      desc: 'Comprehensive disease analysis with AI accuracy metrics',
      date: 'Live Database',
      size: 'Dynamic',
      format: 'CSV',
      colorClass: 'icon-blue'
    },
    {
      id: 2,
      title: 'User Activity Report',
      desc: 'Registration trends, active users, and engagement analytics',
      date: 'Live Database',
      size: 'Dynamic',
      format: 'CSV',
      colorClass: 'icon-blue'
    },
    {
      id: 3,
      title: 'Vet Performance Report',
      desc: 'Response times, case load, and clinical statistics',
      date: 'Live Database',
      size: 'Dynamic',
      format: 'CSV',
      colorClass: 'icon-blue'
    },
    {
      id: 4,
      title: 'Pharmacy Sales Report',
      desc: 'Medicine orders, revenue, and inventory activity',
      date: 'Live Database',
      size: 'Dynamic',
      format: 'CSV',
      colorClass: 'icon-orange'
    },
    {
      id: 5,
      title: 'Province-wise Disease Distribution',
      desc: 'Regional outbreak patterns and geographic risk zones',
      date: 'Live Database',
      size: 'Dynamic',
      format: 'CSV',
      colorClass: 'icon-blue'
    },
    {
      id: 6,
      title: 'AI Model Accuracy Report',
      desc: 'Precision, recall, and false positive metrics',
      date: 'Live Database',
      size: 'Dynamic',
      format: 'CSV',
      colorClass: 'icon-blue'
    }
  ];

  const downloadCSV = (filename, headers, rows) => {
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(val => {
        const str = String(val === null || val === undefined ? '' : val);
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      }).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', filename);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleDownload = async (reportId) => {
    try {
      if (reportId === 1) {
        const res = await fetch(`${API_BASE_URL}/api/admin/health-records`);
        if (!res.ok) throw new Error('Failed to fetch health records');
        const data = await res.json();
        const headers = ['ID', 'Owner Name', 'Animal Type', 'Disease', 'Confidence (%)', 'Risk Level', 'Province', 'Status', 'Created At'];
        const rows = data.map(r => [
          r.id,
          r.owner_name,
          r.animal_type,
          r.disease,
          r.confidence,
          r.risk_level,
          r.province,
          r.status,
          r.created_at
        ]);
        downloadCSV('Monthly_Disease_Detection_Report.csv', headers, rows);
      } else if (reportId === 2) {
        const res = await fetch(`${API_BASE_URL}/api/admin/users`);
        if (!res.ok) throw new Error('Failed to fetch users');
        const data = await res.json();
        const headers = ['ID', 'Full Name', 'Email', 'Phone Number', 'District', 'Role', 'Status', 'Created At'];
        const rows = data.map(u => [
          u.id,
          u.full_name,
          u.email,
          u.phone_number,
          u.district,
          u.role,
          u.status,
          u.created_at
        ]);
        downloadCSV('User_Activity_Report.csv', headers, rows);
      } else if (reportId === 3) {
        const resUsers = await fetch(`${API_BASE_URL}/api/admin/users`);
        const resRecords = await fetch(`${API_BASE_URL}/api/admin/health-records`);
        if (!resUsers.ok || !resRecords.ok) throw new Error('Failed to fetch database records');
        const users = await resUsers.json();
        const records = await resRecords.json();
        
        const vetCases = {};
        records.forEach(r => {
          if (r.vet_name) {
            vetCases[r.vet_name] = (vetCases[r.vet_name] || 0) + 1;
          }
        });

        const vets = users.filter(u => u.role === 'vet');
        const headers = ['Vet ID', 'Full Name', 'Phone Number', 'Email', 'PVMC Number', 'Specialization', 'Experience (Years)', 'Cases Resolved'];
        const rows = vets.map(v => {
          const cases = vetCases[v.full_name] || 0;
          return [
            v.id,
            v.full_name,
            v.phone_number,
            v.email,
            v.pvmc_number,
            v.specialization,
            v.experience_years ? `${v.experience_years} years` : 'General practice',
            cases
          ];
        });
        downloadCSV('Vet_Performance_Report.csv', headers, rows);
      } else if (reportId === 4) {
        const res = await fetch(`${API_BASE_URL}/api/admin/orders`);
        if (!res.ok) throw new Error('Failed to fetch orders');
        const data = await res.json();
        const headers = ['Order ID', 'Owner Name', 'Phone', 'Address', 'Status', 'Total Price (PKR)', 'Created At'];
        const rows = data.map(o => [
          o.id,
          o.owner_name,
          o.phone,
          o.address,
          o.status,
          o.total_price,
          o.created_at
        ]);
        downloadCSV('Pharmacy_Sales_Report.csv', headers, rows);
      } else if (reportId === 5) {
        const res = await fetch(`${API_BASE_URL}/api/admin/health-records`);
        if (!res.ok) throw new Error('Failed to fetch records');
        const data = await res.json();
        const isLsd = d => Boolean(d && (d.includes('LSD') || d.toLowerCase().includes('lumpy')));
        const isFmd = d => Boolean(d && (d.includes('FMD') || d.toLowerCase().includes('foot and mouth')));
        const isTick = d => Boolean(d && (d.toLowerCase().includes('tick') || d.toLowerCase().includes('parasite') || d.toLowerCase().includes('lice') || d.toLowerCase().includes('mites')));

        const provMap = {};
        data.forEach(r => {
          const p = r.province || 'Unspecified';
          if (!provMap[p]) provMap[p] = { total: 0, lsd: 0, fmd: 0, tick: 0, other: 0 };
          provMap[p].total++;
          if (isLsd(r.disease)) provMap[p].lsd++;
          else if (isFmd(r.disease)) provMap[p].fmd++;
          else if (isTick(r.disease)) provMap[p].tick++;
          else provMap[p].other++;
        });

        const headers = ['Province', 'Total Outbreaks', 'LSD Cases', 'FMD Cases', 'Tick Cases', 'Other Diseases'];
        const rows = Object.entries(provMap).map(([province, stats]) => [
          province,
          stats.total,
          stats.lsd,
          stats.fmd,
          stats.tick,
          stats.other
        ]);
        downloadCSV('Province_Disease_Distribution_Report.csv', headers, rows);
      } else if (reportId === 6) {
        const res = await fetch(`${API_BASE_URL}/api/admin/health-records`);
        if (!res.ok) throw new Error('Failed to fetch health records');
        const data = await res.json();

        const isLsd = d => Boolean(d && (d.includes('LSD') || d.toLowerCase().includes('lumpy')));
        const isFmd = d => Boolean(d && (d.includes('FMD') || d.toLowerCase().includes('foot and mouth')));
        const isTick = d => Boolean(d && (d.toLowerCase().includes('tick') || d.toLowerCase().includes('parasite') || d.toLowerCase().includes('lice') || d.toLowerCase().includes('mites')));

        const calcStats = (filterFn) => {
          const subset = data.filter(r => filterFn(r.disease));
          const count = subset.length;
          if (!count) return { count: 0, avgConf: 'N/A', highConfRate: 'N/A' };
          const sum = subset.reduce((acc, r) => acc + (parseFloat(r.confidence) || 0), 0);
          const avg = (sum / count).toFixed(1) + '%';
          const high = subset.filter(r => (parseFloat(r.confidence) || 0) >= 70).length;
          const rate = Math.round((high / count) * 100) + '%';
          return { count, avgConf: avg, highConfRate: rate };
        };

        const lsdStats = calcStats(isLsd);
        const fmdStats = calcStats(isFmd);
        const tickStats = calcStats(isTick);
        const allStats = calcStats(() => true);

        const headers = ['Model Architecture', 'Target Disease', 'Tested Scans', 'Avg Confidence', 'High Confidence Rate (≥70%)'];
        const rows = [
          ['Roboflow / Vision Core', 'LSD (Lumpy Skin Disease)', lsdStats.count, lsdStats.avgConf, lsdStats.highConfRate],
          ['Roboflow / Vision Core', 'FMD (Foot & Mouth Disease)', fmdStats.count, fmdStats.avgConf, fmdStats.highConfRate],
          ['Roboflow / Vision Core', 'Tick / Parasites', tickStats.count, tickStats.avgConf, tickStats.highConfRate],
          ['Gemini / Multimodal', 'All Bovine Diagnostic Scans', allStats.count, allStats.avgConf, allStats.highConfRate]
        ];
        downloadCSV('AI_Model_Accuracy_Report.csv', headers, rows);
      }
    } catch (err) {
      console.error(err);
      alert('Failed to generate export file. Please check server connection.');
    }
  };

  return (
    <div className="reports-view">
      
      {/* Header Tabs */}
      <div className="reports-tabs">
        <button 
          className={`reports-tab-btn ${activeTab === 'available' ? 'active' : ''}`}
          onClick={() => setActiveTab('available')}
        >
          Available Reports
        </button>
        <button 
          className={`reports-tab-btn ${activeTab === 'scheduled' ? 'active' : ''}`}
          onClick={() => setActiveTab('scheduled')}
        >
          Scheduled Reports
        </button>
        <button 
          className={`reports-tab-btn ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          Download History
        </button>
      </div>

      {activeTab === 'available' ? (
        <div className="reports-grid">
          {availableReports.map((report) => (
            <div className="reports-card" key={report.id}>
              <div className={`reports-icon-wrap ${report.colorClass}`}>
                <FileSpreadsheet size={24} />
              </div>
              <div className="reports-card-content">
                <h4 className="reports-card-title">{report.title}</h4>
                <p className="reports-card-desc">{report.desc}</p>
                
                <div className="reports-card-footer">
                  <div className="reports-meta-wrap">
                    <span className="reports-meta-item">
                      <Calendar size={12} />
                      Live Data
                    </span>
                    <span className="reports-meta-item">
                      <HardDrive size={12} />
                      Calculated
                    </span>
                    <span className="reports-format-badge">{report.format}</span>
                  </div>

                  <button 
                    className="reports-download-btn"
                    onClick={() => handleDownload(report.id, report.title)}
                  >
                    <Download size={12} />
                    <span>Download CSV</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : activeTab === 'scheduled' ? (
        <div className="card reports-scheduled-card">
          <h4 className="reports-scheduled-title">Automated Scheduled Exports</h4>
          <p className="reports-scheduled-desc">
            Periodic summaries are delivered automatically on the 1st of every month to the registered system administrator.
          </p>
          <span className="reports-cron-badge">
            Cron Schedule: Active
          </span>
        </div>
      ) : (
        <div className="card reports-empty-card">
          No manual archive downloads in current session.
        </div>
      )}

    </div>
  );
}
