import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Trash2, Shield, User, BarChart2, FileText, Lock, LogOut, Camera, UserPlus } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

const API_BASE = "http://localhost:5000/api";

function App() {
  // Navigation & Authentication States
  const [view, setView] = useState('landing'); // 'landing', 'student_dash', 'admin_dash'
  const [studentAuth, setStudentAuth] = useState(null); 
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);

  // Student Portal Form Inputs
  const [loginAdmissionNo, setLoginAdmissionNo] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  
  // Registration Inputs
  const [regAdmissionNo, setRegAdmissionNo] = useState('');
  const [regName, setRegName] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regDept, setRegDept] = useState('Computer Engineering');
  const [regSem, setRegSem] = useState('S6');

  // Edit Profile Inputs
  const [editName, setEditName] = useState('');
  const [editDept, setEditDept] = useState('');
  const [editSem, setEditSem] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);

  // Feedback Inputs
  const [department, setDepartment] = useState('Computer Engineering');
  const [semester, setSemester] = useState('S6');
  const [teacherRating, setTeacherRating] = useState(5);
  const [infrastructureRating, setInfrastructureRating] = useState(5);
  const [comments, setComments] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);

  // Admin Data Storage
  const [adminFeedback, setAdminFeedback] = useState([]);
  const [analyticsData, setAnalyticsData] = useState([]);

  const handleStudentRegister = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_BASE}/student/register`, {
        admissionNo: regAdmissionNo,
        name: regName,
        password: regPassword,
        department: regDept,
        semester: regSem
      });
      alert("🎉 Account created successfully! You can now log in.");
      setRegAdmissionNo(''); setRegName(''); setRegPassword('');
    } catch (err) {
      const serverMessage = err.response?.data?.error;
      const genericMessage = err.message;
      alert("❌ Registration failed: " + (serverMessage || genericMessage));
    }
  };

  const handleStudentLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${API_BASE}/student/login`, {
        admissionNo: loginAdmissionNo,
        password: loginPassword
      });
      setStudentAuth(res.data.student);
      setEditName(res.data.student.name);
      setEditDept(res.data.student.department);
      setEditSem(res.data.student.semester);
      setView('student_dash');
    } catch (err) {
      const serverMessage = err.response?.data?.error;
      alert("❌ Login failed: " + (serverMessage || err.message));
    }
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('name', editName);
    formData.append('department', editDept);
    formData.append('semester', editSem);
    if (selectedFile) formData.append('profilePic', selectedFile);

    try {
      const res = await axios.put(`${API_BASE}/student/profile/${studentAuth.admissionNo}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      alert("🎉 Profile metadata & photo saved permanently!");
      setStudentAuth(res.data.student);
      setSelectedFile(null);
    } catch (err) {
      alert("Profile update error: " + err.message);
    }
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    const submission = {
      studentId: studentAuth.admissionNo,
      studentName: studentAuth.name,
      isAnonymous,
      department,
      semester,
      teacherRating,
      infrastructureRating,
      comments
    };

    try {
      await axios.post(`${API_BASE}/feedback`, submission);
      alert("🎉 Feedback saved permanently in the database!");
      setComments('');
    } catch (err) {
      alert("Error saving submission: " + err.message);
    }
  };

  const fetchAdminData = async () => {
    try {
      const res = await axios.get(`${API_BASE}/feedback/admin`);
      setAdminFeedback(res.data);
      
      const deptData = {};
      res.data.forEach(item => {
        if (!deptData[item.department]) {
          deptData[item.department] = { name: item.department, total: 0, count: 0 };
        }
        deptData[item.department].total += (item.teacherRating + item.infrastructureRating) / 2;
        deptData[item.department].count += 1;
      });
      setAnalyticsData(Object.values(deptData).map(d => ({
        name: d.name,
        AverageRating: parseFloat((d.total / d.count).toFixed(1))
      })));
    } catch (err) {
      console.error(err);
    }
  };

  const handleAdminAuth = (e) => {
    e.preventDefault();
    if (adminPassword === "admin@gptn") {
      setIsAdminAuthenticated(true);
      setShowAdminModal(false);
      setAdminPassword('');
      fetchAdminData();
      setView('admin_dash');
    } else {
      alert("❌ Vault authorization failed. Access denied.");
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      await axios.put(`${API_BASE}/feedback/status/${id}`, { status: newStatus });
      fetchAdminData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteFeedback = async (id) => {
    if (window.confirm("Wipe this record permanently?")) {
      try {
        await axios.delete(`${API_BASE}/feedback/${id}`);
        fetchAdminData();
      } catch (err) {
        console.error(err);
      }
    }
  };

  return (
    <div style={{ fontFamily: 'sans-serif', padding: '10px 20px', maxWidth: '1200px', margin: '0 auto', color: '#333', height: 'calc(100vh - 20px)', display: 'flex', flexDirection: 'column', boxSizing: 'border-box', overflow: 'hidden' }}>
      
      {/* GLOBAL BANNER */}
      <header style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '3px solid #007bff', paddingBottom: '8px', alignItems: 'center', flexShrink: 0 }}>
        <h1 style={{ fontSize: '22px', color: '#007bff', margin: 0, cursor: 'pointer' }} onClick={() => setView('landing')}>GPT Nedumangad Feedback Hub</h1>
        {view !== 'landing' && (
          <button onClick={() => { setStudentAuth(null); setIsAdminAuthenticated(false); setView('landing'); }} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '6px 12px', background: '#dc3545', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '13px' }}>
            <LogOut size={14}/> Sign Out
          </button>
        )}
      </header>

      {/* --- 1. GATEWAY UNIFIED LANDING PAGE (COMPACT) --- */}
      {view === 'landing' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', paddingBottom: '20px' }}>
          <h2 style={{ color: '#555', margin: '0 0 20px 0', fontSize: '24px' }}>Unified Governance System</h2>
          
          <div style={{ display: 'flex', gap: '25px', justifyContent: 'center', alignItems: 'stretch', width: '100%', maxWidth: '850px' }}>
            
            {/* Student Account Portal Container */}
            <div style={{ background: '#fcfcfc', border: '1px solid #ddd', borderRadius: '8px', padding: '15px 20px', width: '380px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ textAlign: 'center' }}>
                <User size={30} color="#007bff" style={{ margin: '0 auto' }} />
                <h3 style={{ margin: '4px 0 8px 0', fontSize: '18px' }}>Student Gateway</h3>
              </div>
              
              {/* Login Form */}
              <form onSubmit={handleStudentLogin} style={{ display: 'flex', flexDirection: 'column', gap: '6px', textAlign: 'left' }}>
                <label style={{ fontSize: '13px' }}><b>Admission Number:</b></label>
                <input type="text" required value={loginAdmissionNo} onChange={(e) => setLoginAdmissionNo(e.target.value)} placeholder="e.g. DET2026001" style={{ padding: '6px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '13px' }} />
                <label style={{ fontSize: '13px' }}><b>Password:</b></label>
                <input type="password" required value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} placeholder="••••••••" style={{ padding: '6px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '13px' }} />
                <button type="submit" style={{ padding: '8px', background: '#007bff', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px', marginTop: '4px' }}>Sign Into Dashboard</button>
              </form>

              <hr style={{ margin: '10px 0', border: '0', borderTop: '1px solid #eee' }} />
              
              {/* Registration Section */}
              <h4 style={{ margin: '0 0 4px 0', fontSize: '14px', textAlign: 'center' }}><UserPlus size={14}/> Create Student Account</h4>
              <form onSubmit={handleStudentRegister} style={{ display: 'flex', flexDirection: 'column', gap: '6px', textAlign: 'left', background: '#f1f7ff', padding: '10px', borderRadius: '6px' }}>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <input type="text" placeholder="Admission No" required value={regAdmissionNo} onChange={(e) => setRegAdmissionNo(e.target.value)} style={{ padding: '5px', width: '50%', fontSize: '12px' }} />
                  <input type="text" placeholder="Full Name" required value={regName} onChange={(e) => setRegName(e.target.value)} style={{ padding: '5px', width: '50%', fontSize: '12px' }} />
                </div>
                <input type="password" placeholder="Create Secure Password" required value={regPassword} onChange={(e) => setRegPassword(e.target.value)} style={{ padding: '5px', fontSize: '12px' }} />
                <div style={{ display: 'flex', gap: '6px' }}>
                  <select value={regDept} onChange={(e) => setRegDept(e.target.value)} style={{ padding: '5px', width: '60%', fontSize: '12px' }}>
                    <option>Computer Engineering</option>
                    <option>Electronics & Communication</option>
                    <option>Electrical & Electronics</option>
                  </select>
                  <select value={regSem} onChange={(e) => setRegSem(e.target.value)} style={{ padding: '5px', width: '40%', fontSize: '12px' }}>
                    <option>S1</option><option>S2</option><option>S3</option><option>S4</option><option>S5</option><option>S6</option>
                  </select>
                </div>
                <button type="submit" style={{ padding: '6px', background: '#28a745', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}>Register Account</button>
              </form>
            </div>

            {/* Admin Vault Portal Trigger */}
            <div style={{ background: '#fcfcfc', border: '1px solid #ddd', borderRadius: '8px', padding: '25px', width: '300px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
              <Lock size={40} color="#28a745" />
              <h3 style={{ margin: '10px 0', fontSize: '18px' }}>Administrative Vault</h3>
              <p style={{ color: '#666', fontSize: '13px', textAlign: 'center', margin: '0 0 20px 0', lineHeight: '1.4' }}>Secure monitoring analytics interface intended for institutional faculty oversight boards.</p>
              <button onClick={() => setShowAdminModal(true)} style={{ width: '100%', padding: '10px', background: '#28a745', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px' }}>Authorize Access</button>
            </div>

          </div>
        </div>
      )}

      {/* ADMIN SECURITY MODAL */}
      {showAdminModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
          <div style={{ background: 'white', padding: '25px', borderRadius: '8px', width: '320px', textAlign: 'center' }}>
            <h3 style={{ margin: '0 0 10px 0' }}>Enter Administrative Key</h3>
            <form onSubmit={handleAdminAuth}>
              <input type="password" required value={adminPassword} onChange={(e) => setAdminPassword(e.target.value)} placeholder="••••••••" style={{ width: '90%', padding: '8px', margin: '10px 0', border: '1px solid #ccc', textAlign: 'center', fontSize: '16px' }} />
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
                <button type="button" onClick={() => setShowAdminModal(false)} style={{ padding: '6px 12px', background: '#ccc', border: 'none', borderRadius: '4px', fontSize: '13px' }}>Cancel</button>
                <button type="submit" style={{ padding: '6px 12px', background: '#28a745', color: 'white', border: 'none', borderRadius: '4px', fontSize: '13px' }}>Unlock Vault</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- 2. ADVANCED STUDENT PROFILE DASHBOARD --- */}
      {view === 'student_dash' && studentAuth && (
        <div style={{ marginTop: '15px', display: 'flex', gap: '20px', flexWrap: 'wrap', flex: 1, overflowY: 'auto', paddingRight: '5px' }}>
          
          {/* Left Profile Card Panel */}
          <div style={{ flex: '1', minWidth: '300px', background: '#f9f9f9', padding: '15px', borderRadius: '8px', border: '1px solid #e0e0e0', height: 'fit-content' }}>
            <div style={{ textAlign: 'center', marginBottom: '15px' }}>
              <div style={{ position: 'relative', display: 'inline-block' }}>
                <img 
                  src={studentAuth.profilePic ? `http://localhost:5000${studentAuth.profilePic}` : "https://via.placeholder.com/100"} 
                  alt="Profile" 
                  style={{ width: '100px', height: '100px', borderRadius: '50%', objectFit: 'cover', border: '3px solid #007bff' }} 
                />
                <label style={{ position: 'absolute', bottom: '0', right: '0', background: '#007bff', color: 'white', padding: '5px', borderRadius: '50%', cursor: 'pointer' }}>
                  <Camera size={14}/>
                  <input type="file" onChange={(e) => setSelectedFile(e.target.files[0])} style={{ display: 'none' }} />
                </label>
              </div>
              <h3 style={{ margin: '8px 0 2px', fontSize: '16px' }}>{studentAuth.name}</h3>
              <p style={{ color: '#777', margin: 0, fontSize: '13px' }}>ID: {studentAuth.admissionNo}</p>
              {selectedFile && <p style={{ fontSize: '11px', color: 'green', margin: '3px 0 0 0' }}>📍 Staged</p>}
            </div>

            <form onSubmit={handleProfileUpdate} style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px' }}>
              <label><b>Display Name:</b></label>
              <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} style={{ padding: '6px' }} />
              
              <label><b>Department:</b></label>
              <select value={editDept} onChange={(e) => setEditDept(e.target.value)} style={{ padding: '6px' }}>
                <option>Computer Engineering</option>
                <option>Electronics & Communication</option>
                <option>Electrical & Electronics</option>
              </select>

              <label><b>Current Semester:</b></label>
              <select value={editSem} onChange={(e) => setEditSem(e.target.value)} style={{ padding: '6px' }}>
                <option>S1</option><option>S2</option><option>S3</option><option>S4</option><option>S5</option><option>S6</option>
              </select>

              <button type="submit" style={{ padding: '8px', background: '#007bff', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', marginTop: '4px' }}>Save Details</button>
            </form>
          </div>

          {/* Right Core Feedback Panel */}
          <div style={{ flex: '2', minWidth: '400px', display: 'flex', flexDirection: 'column' }}>
            <h3 style={{ margin: '0 0 10px 0', fontSize: '18px' }}>File Evaluative Feedback</h3>
            <form onSubmit={handleFeedbackSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px', background: '#fff', border: '1px solid #ddd', padding: '15px 20px', borderRadius: '8px' }}>
              
              <div style={{ display: 'flex', gap: '15px' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '13px' }}><b>Target Department:</b></label>
                  <select value={department} onChange={(e) => setDepartment(e.target.value)} style={{ width: '100%', padding: '6px', marginTop: '3px', fontSize: '13px' }}>
                    <option>Computer Engineering</option>
                    <option>Electronics & Communication</option>
                    <option>Electrical & Electronics</option>
                  </select>
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '13px' }}><b>Semester Context:</b></label>
                  <select value={semester} onChange={(e) => setSemester(e.target.value)} style={{ width: '100%', padding: '6px', marginTop: '3px', fontSize: '13px' }}>
                    <option>S1</option><option>S2</option><option>S3</option><option>S4</option><option>S5</option><option>S6</option>
                  </select>
                </div>
              </div>

              <div style={{ fontSize: '13px' }}>
                <label><b>Teacher Evaluation Rating (1-5):</b></label>
                <input type="number" min="1" max="5" value={teacherRating} onChange={(e) => setTeacherRating(Number(e.target.value))} style={{ padding: '5px', width: '45px', marginLeft: '10px' }} />
              </div>

              <div style={{ fontSize: '13px' }}>
                <label><b>Infrastructure Quality Score (1-5):</b></label>
                <input type="number" min="1" max="5" value={infrastructureRating} onChange={(e) => setInfrastructureRating(Number(e.target.value))} style={{ padding: '5px', width: '45px', marginLeft: '10px' }} />
              </div>

              <div>
                <label style={{ fontSize: '13px' }}><b>Detailed Constructive Review Comments:</b></label>
                <textarea required rows="3" value={comments} onChange={(e) => setComments(e.target.value)} placeholder="Provide constructive criticism..." style={{ width: '100%', padding: '8px', marginTop: '3px', boxSizing: 'border-box', fontSize: '13px' }}></textarea>
              </div>

              <div>
                <label style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
                  <input type="checkbox" checked={isAnonymous} onChange={(e) => setIsAnonymous(e.target.checked)} />
                  <Shield size={16} color="orange"/> Mask Identity: Submit Form Anonymously
                </label>
              </div>

              <button type="submit" style={{ padding: '10px', background: '#28a745', color: 'white', border: 'none', borderRadius: '4px', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer', marginTop: '5px' }}>Submit System Feedback</button>
            </form>
          </div>

        </div>
      )}

      {/* --- 3. FACULTY DASHBOARD & OVERVIEW --- */}
      {view === 'admin_dash' && isAdminAuthenticated && (
        <div style={{ marginTop: '15px', display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
            <h3 style={{ margin: 0, fontSize: '18px' }}>Administrative Analytics Portal</h3>
            <button onClick={() => window.print()} style={{ padding: '6px 12px', background: '#6c757d', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '13px' }}>
              <FileText size={14} /> Print/Generate PDF Report
            </button>
          </div>

          {analyticsData.length > 0 && (
            <div style={{ height: 160, background: '#fff', padding: '5px', border: '1px solid #ddd', margin: '10px 0', borderRadius: '6px', flexShrink: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analyticsData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" style={{ fontSize: '12px' }} />
                  <YAxis domain={[0, 5]} style={{ fontSize: '12px' }} />
                  <Tooltip />
                  <Bar dataKey="AverageRating" fill="#28a745" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          <div style={{ flex: 1, overflowY: 'auto', border: '1px solid #ddd', borderRadius: '4px', marginTop: '5px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead style={{ position: 'sticky', top: 0, background: '#eee', zIndex: 10 }}>
                <tr style={{ textAlign: 'left' }}>
                  <th style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>Photo</th>
                  <th style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>Student ID</th>
                  <th style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>Department</th>
                  <th style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>Sem</th>
                  <th style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>Rating</th>
                  <th style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>Comments</th>
                  <th style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>Action Log Status</th>
                  <th style={{ padding: '8px', borderBottom: '1px solid #ddd', textAlign: 'center' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {adminFeedback.map((item) => (
                  <tr key={item._id}>
                    {/* FIXED: DYNAMIC RENDER CHECK FOR ACTUAL MULTIPART COMPONENT PIC */}
                    <td style={{ padding: '6px 8px', borderBottom: '1px solid #ddd', verticalAlign: 'middle' }}>
                      <img 
                        src={
                          item.isAnonymous || item.studentId === "ANONYMOUS"
                            ? "https://api.dicebear.com/7.x/bottts/svg?seed=masked" 
                            : item.profilePic 
                              ? `http://localhost:5000${item.profilePic}`
                              : "https://api.dicebear.com/7.x/initials/svg?seed=" + item.studentId
                        } 
                        alt="Avatar" 
                        style={{ width: '30px', height: '30px', borderRadius: '50%', objectFit: 'cover', border: '1px solid #ccc', display: 'block' }} 
                      />
                    </td>
                    <td style={{ padding: '8px', borderBottom: '1px solid #ddd', verticalAlign: 'middle' }}><b>{item.studentId}</b></td>
                    <td style={{ padding: '8px', borderBottom: '1px solid #ddd', verticalAlign: 'middle' }}>{item.department}</td>
                    <td style={{ padding: '8px', borderBottom: '1px solid #ddd', verticalAlign: 'middle' }}>{item.semester}</td>
                    <td style={{ padding: '8px', borderBottom: '1px solid #ddd', verticalAlign: 'middle' }}>{item.teacherRating} ⭐</td>
                    <td style={{ padding: '8px', borderBottom: '1px solid #ddd', verticalAlign: 'middle' }}>{item.comments}</td>
                    <td style={{ padding: '8px', borderBottom: '1px solid #ddd', verticalAlign: 'middle' }}>
                      <select 
                        value={item.status} 
                        onChange={(e) => handleStatusChange(item._id, e.target.value)}
                        style={{ padding: '3px', borderRadius: '4px', background: item.status === 'Pending Review' ? '#fff3cd' : item.status === 'Forwarded to HOD' ? '#cff4fc' : '#d1e7dd', fontSize: '12px', border: '1px solid #ccc' }}
                      >
                        <option>Pending Review</option>
                        <option>Forwarded to HOD</option>
                        <option>Action Taken / Resolved</option>
                      </select>
                    </td>
                    <td style={{ padding: '8px', borderBottom: '1px solid #ddd', textAlign: 'center', verticalAlign: 'middle' }}>
                      <button onClick={() => handleDeleteFeedback(item._id)} style={{ background: 'none', border: 'none', color: 'red', cursor: 'pointer' }}><Trash2 size={14} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}

export default App;