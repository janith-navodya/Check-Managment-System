import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, CreditCard } from 'lucide-react';

const Calendar = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [cheques, setCheques] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(null);
  const [detailModalCheque, setDetailModalCheque] = useState(null);


  const fetchCheques = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/cheques', {
        headers: { 'Authorization': `Bearer ${sessionStorage.getItem('token')}` }
      });
      const result = await response.json();
      setCheques(result);
    } catch (error) {
      console.error('Error fetching cheques:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCheques();
  }, []);

  const getDaysInMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
  };

  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));
  };

  const daysInMonth = getDaysInMonth(currentDate);
  const firstDay = getFirstDayOfMonth(currentDate);
  const monthName = currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const renderDays = () => {
    const days = [];
    const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    
    weekdays.forEach(day => {
      days.push(
        <div key={`header-${day}`} style={{ padding: '10px', textAlign: 'center', fontWeight: '500', color: 'var(--text-secondary)' }}>
          {day}
        </div>
      );
    });

    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="calendar-day empty"></div>);
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const dateString = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      
      const dayCheques = cheques.filter(c => c.deposit_date && c.deposit_date.startsWith(dateString));
      const totalAmount = dayCheques.reduce((sum, c) => sum + Number(c.amount), 0);

      const isToday = new Date().toDateString() === new Date(currentDate.getFullYear(), currentDate.getMonth(), d).toDateString();

      days.push(
        <div 
          key={d} 
          className={`calendar-day ${isToday ? 'today' : ''} ${selectedDate === dateString ? 'selected' : ''}`}
          onClick={() => setSelectedDate(dateString)}
          style={{ 
            minHeight: '100px', 
            padding: '10px', 
            border: '1px solid rgba(255,255,255,0.05)', 
            cursor: 'pointer',
            background: selectedDate === dateString ? 'rgba(59, 130, 246, 0.1)' : 'transparent',
            transition: 'all 0.2s'
          }}
        >
          <div style={{ fontWeight: '500', marginBottom: '8px', color: isToday ? 'var(--accent-primary)' : '#fff' }}>{d}</div>
          {dayCheques.length > 0 && (
            <div style={{ background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.2)', padding: '4px 8px', borderRadius: '4px', fontSize: '0.75rem' }}>
              <div style={{ color: 'var(--accent-success)', fontWeight: 'bold' }}>{dayCheques.length} Cheques</div>
              <div style={{ color: '#fff' }}>LKR {totalAmount.toLocaleString()}</div>
            </div>
          )}
        </div>
      );
    }

    return days;
  };

  const getSelectedDateCheques = () => {
    if (!selectedDate) return [];
    return cheques.filter(c => c.deposit_date && c.deposit_date.startsWith(selectedDate));
  };

  const selectedCheques = getSelectedDateCheques();

  return (
    <div className="dashboard-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '32px' }}>
        <div>
          <h1>Cheque Calendar</h1>
          <p className="subtitle">View and track upcoming cheque deposit dates.</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' }}>
        <div className="glass-panel" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <h2 style={{ margin: 0 }}>{monthName}</h2>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button onClick={prevMonth} style={{ background: 'rgba(255,255,255,0.05)', border: 'none', color: '#fff', padding: '8px', borderRadius: '6px', cursor: 'pointer' }}>
                <ChevronLeft size={20} />
              </button>
              <button onClick={nextMonth} style={{ background: 'rgba(255,255,255,0.05)', border: 'none', color: '#fff', padding: '8px', borderRadius: '6px', cursor: 'pointer' }}>
                <ChevronRight size={20} />
              </button>
            </div>
          </div>

          {loading ? (
            <div style={{ padding: '40px', textAlign: 'center' }}>Loading calendar data...</div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '8px' }}>
              {renderDays()}
            </div>
          )}
        </div>

        <div className="glass-panel" style={{ padding: '24px', alignSelf: 'start', minHeight: '400px' }}>
          <h2 style={{ marginTop: 0, marginBottom: '24px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '16px' }}>
            {selectedDate ? new Date(selectedDate).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) : 'Select a date'}
          </h2>
          
          {!selectedDate ? (
            <div style={{ color: 'var(--text-secondary)', textAlign: 'center', marginTop: '40px' }}>
              Click on a day in the calendar to view scheduled cheques.
            </div>
          ) : selectedCheques.length === 0 ? (
            <div style={{ color: 'var(--text-secondary)', textAlign: 'center', marginTop: '40px' }}>
              No cheques scheduled for this date.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ padding: '12px', background: 'rgba(59, 130, 246, 0.1)', borderRadius: '8px', border: '1px solid rgba(59, 130, 246, 0.2)', marginBottom: '8px' }}>
                <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>Total Expected</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--accent-primary)' }}>
                  LKR {selectedCheques.reduce((sum, c) => sum + Number(c.amount), 0).toLocaleString()}
                </div>
              </div>

              {selectedCheques.map(cheque => (
                <div key={cheque.id} style={{ padding: '16px', background: 'rgba(255,255,255,0.03)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <div style={{ fontWeight: '500', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <CreditCard size={16} color="var(--text-secondary)" />
                      {cheque.cheque_number}
                    </div>
                    <span style={{ fontSize: '0.75rem', padding: '2px 6px', borderRadius: '4px', background: 'rgba(255,255,255,0.1)' }}>
                      {cheque.status}
                    </span>
                  </div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '8px' }}>
                    Supplier: {cheque.supplier_name || 'N/A'}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px' }}>
                    <button 
                      onClick={() => setDetailModalCheque(cheque)}
                      style={{ background: 'rgba(59, 130, 246, 0.1)', border: 'none', color: 'var(--accent-primary)', fontSize: '0.8rem', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: '500' }}
                    >
                      View More Details
                    </button>
                    <div style={{ fontWeight: 'bold', color: 'var(--accent-success)' }}>
                      LKR {Number(cheque.amount).toLocaleString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {detailModalCheque && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="glass-panel" style={{ padding: '32px', width: '100%', maxWidth: '500px', background: 'var(--bg-card)' }}>
            <h2 style={{ marginTop: 0, marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CreditCard size={24} color="var(--accent-primary)" />
              Cheque Details
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
                <div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Cheque Number</div>
                  <div style={{ fontSize: '1.1rem', fontWeight: '600' }}>{detailModalCheque.cheque_number}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Amount (LKR)</div>
                  <div style={{ fontSize: '1.1rem', fontWeight: '700', color: 'var(--accent-success)' }}>
                    LKR {Number(detailModalCheque.amount).toLocaleString()}
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
                <div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Supplier</div>
                  <div style={{ fontWeight: '500' }}>{detailModalCheque.supplier_name || '-'}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Bank Name</div>
                  <div style={{ fontWeight: '500' }}>{detailModalCheque.bank_name || '-'}</div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
                <div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Received Date</div>
                  <div>{detailModalCheque.received_date ? new Date(detailModalCheque.received_date).toLocaleDateString() : '-'}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Deposit Date</div>
                  <div>{detailModalCheque.deposit_date ? new Date(detailModalCheque.deposit_date).toLocaleDateString() : '-'}</div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
                <div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Status</div>
                  <span style={{ 
                    display: 'inline-block', padding: '2px 8px', borderRadius: '4px', fontSize: '0.85rem', marginTop: '4px', width: 'fit-content',
                    background: detailModalCheque.status === 'Deposited' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                    color: detailModalCheque.status === 'Deposited' ? 'var(--accent-success)' : 'var(--accent-warning)'
                  }}>
                    {detailModalCheque.status}
                  </span>
                </div>
                <div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Location</div>
                  <div style={{ fontWeight: '500', marginTop: '4px' }}>{detailModalCheque.location}</div>
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Description / Notes</div>
                <div style={{ padding: '8px', background: 'rgba(255,255,255,0.02)', borderRadius: '4px', border: '1px solid var(--border-color)', minHeight: '40px', marginTop: '4px' }}>
                  {detailModalCheque.description || 'No description provided.'}
                </div>
              </div>

              {detailModalCheque.reason && (
                <div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Reason / Remarks</div>
                  <div style={{ padding: '8px', background: 'rgba(239, 68, 68, 0.05)', borderRadius: '4px', border: '1px solid rgba(239, 68, 68, 0.2)', color: 'var(--accent-danger)', marginTop: '4px' }}>
                    {detailModalCheque.reason}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px' }}>
                <button 
                  onClick={() => setDetailModalCheque(null)} 
                  style={{ padding: '10px 20px', background: 'var(--accent-primary)', border: 'none', color: '#fff', borderRadius: '6px', cursor: 'pointer', fontWeight: '500' }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Calendar;
