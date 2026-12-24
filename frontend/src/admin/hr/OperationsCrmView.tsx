import React, { useState, useEffect } from 'react';
import { apiGetLeads, apiGetInvoices, apiGetAnalytics } from '../api';
import type { LeadItem, InvoiceItem, DashboardAnalytics } from '../types';
import { INITIAL_LEADS, INITIAL_INVOICES, INITIAL_ANALYTICS } from '../mockData';
import { LeadsCrmView } from '../LeadsCrmView';
import { InvoicingView } from '../InvoicingView';
import { OverviewView } from '../OverviewView';

export const OperationsCrmView: React.FC = () => {
  const [subTab, setSubTab] = useState<'leads' | 'invoices' | 'analytics'>('leads');
  const [leads, setLeads] = useState<LeadItem[]>(INITIAL_LEADS);
  const [invoices, setInvoices] = useState<InvoiceItem[]>(INITIAL_INVOICES);
  const [analytics, setAnalytics] = useState<DashboardAnalytics>(INITIAL_ANALYTICS);
  const [preselectedLead, setPreselectedLead] = useState<LeadItem | null>(null);

  useEffect(() => {
    let mounted = true;
    async function loadOps() {
      const [lRes, iRes, aRes] = await Promise.all([apiGetLeads(), apiGetInvoices(), apiGetAnalytics()]);
      if (!mounted) return;
      if (lRes.data) setLeads(lRes.data);
      if (iRes.data) setInvoices(iRes.data);
      if (aRes.data) setAnalytics(aRes.data);
    }
    loadOps();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="adm-view-container">
      <div className="adm-tabs" style={{ marginBottom: '20px' }}>
        <button className={`adm-tab-btn ${subTab === 'leads' ? 'active' : ''}`} onClick={() => setSubTab('leads')}>
          Client Leads & Inquiries ({leads.length})
        </button>
        <button className={`adm-tab-btn ${subTab === 'invoices' ? 'active' : ''}`} onClick={() => setSubTab('invoices')}>
          Invoices & Billing ({invoices.length})
        </button>
        <button className={`adm-tab-btn ${subTab === 'analytics' ? 'active' : ''}`} onClick={() => setSubTab('analytics')}>
          Revenue Analytics
        </button>
      </div>

      {subTab === 'leads' && (
        <LeadsCrmView
          leads={leads}
          onLeadsUpdated={setLeads}
          onCreateInvoiceForLead={(lead) => {
            setPreselectedLead(lead);
            setSubTab('invoices');
          }}
        />
      )}

      {subTab === 'invoices' && (
        <InvoicingView
          invoices={invoices}
          leads={leads}
          preselectedLead={preselectedLead}
          onInvoicesUpdated={setInvoices}
          onClosePreselectedLead={() => setPreselectedLead(null)}
        />
      )}

      {subTab === 'analytics' && (
        <OverviewView
          analytics={analytics}
          onNavigateTab={(t) => setSubTab(t === 'leads' ? 'leads' : 'invoices')}
          onOpenNewInvoice={() => setSubTab('invoices')}
        />
      )}
    </div>
  );
};
