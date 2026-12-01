import { useState, useEffect, useMemo } from 'react'
import { Download, FileText, CheckCircle2, Clock, X, Printer, FileSpreadsheet, Truck, Wheat } from 'lucide-react'
import { Button, Card, PageTitle, Badge } from '../../components/ui'
import ReadAloud from '../../components/ReadAloud'
import { useApp } from '../../context/AppContext'

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/auth').replace(/\/api\/auth.*$/, '')

export default function Payments() {
  const { data, user, cropName, notify } = useApp()
  const [liveBiddingTxs, setLiveBiddingTxs] = useState([])
  const [selectedReceipt, setSelectedReceipt] = useState(null)

  // Auto-sync settled Live Bidding transactions from backend
  useEffect(() => {
    fetch(`${API_BASE}/api/bidding/auctions`)
      .then(r => (r.ok ? r.json() : null))
      .then(json => {
        if (json?.transactions?.length) {
          setLiveBiddingTxs(
            json.transactions.map(tx => ({
              id: tx.id,
              invoiceNo: `INV-BID-${String(tx.id).slice(-6).toUpperCase()}`,
              type: 'live_bid',
              buyer: `${tx.buyerName} (Live Bid)`,
              cropId: tx.cropId,
              qty: tx.qtyQ,
              price: tx.pricePerQ,
              date: new Date(tx.settledAt).toISOString().slice(0, 10),
              status: 'Paid',
              farmerId: tx.farmerId,
            }))
          )
        }
      })
      .catch(() => {})
  }, [])

  const rows = useMemo(() => {
    const allContracts = data.contracts || []
    const userRows = allContracts.filter(
      (c) => c.farmerId === user?.id || c.farmerId === user?.mobile || !c.farmerId
    )
    const base = userRows.length > 0 ? userRows : allContracts
    const merged = [...liveBiddingTxs, ...base]
    const seen = new Set()
    return merged.filter(r => {
      if (seen.has(r.id)) return false
      seen.add(r.id)
      return true
    })
  }, [data.contracts, user, liveBiddingTxs])

  const downloadTxt = (c) => {
    const inv = c.invoiceNo || `INV-KS-${String(c.id).toUpperCase()}`
    const text = `================================================
KISANSETU SMART MARKET ADVISOR
AUTOMATED COMMERCIAL INVOICE / RECEIPT
================================================
Invoice No     : ${inv}
Transaction ID : ${c.id}
Type           : ${c.type === 'transport' ? 'Transportation Booking' : c.type === 'live_bid' ? 'Live Bidding Settlement' : 'Crop Sale Contract'}
Date           : ${c.date}
Farmer Name    : ${user?.name || 'Farmer'}
Counterparty   : ${c.buyer}
Commodity      : ${cropName(c.cropId)}
Weight (Qty)   : ${c.qty} Quintals
Rate           : ₹${Number(c.price).toLocaleString('en-IN')} / Quintal
------------------------------------------------
Gross Total    : ₹${(c.qty * c.price).toLocaleString('en-IN')}
Platform Fee   : ₹0 (Free for Farmers)
Net Payable    : ₹${(c.qty * c.price).toLocaleString('en-IN')}
Status         : ${c.status}
================================================
Auto-synced by KisanSetu Commercial Ledger`

    const blob = new Blob([text], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `kisansetu-invoice-${inv}.txt`
    a.click()
    notify(`Downloaded invoice ${inv}`)
  }

  const downloadCsvReport = () => {
    const header = ['Invoice No', 'Transaction ID', 'Type', 'Counterparty', 'Crop', 'Qty (q)', 'Rate (INR/q)', 'Total (INR)', 'Date', 'Status']
    const lines = rows.map(c => [
      c.invoiceNo || `INV-KS-${c.id}`,
      c.id,
      c.type === 'transport' ? 'Transport' : c.type === 'live_bid' ? 'Live Bid' : 'Crop Sale',
      `"${String(c.buyer).replace(/"/g, '""')}"`,
      cropName(c.cropId),
      c.qty,
      c.price,
      c.qty * c.price,
      c.date,
      c.status,
    ].join(','))
    const csv = [header.join(','), ...lines].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `kisansetu-transaction-report-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    notify(`📊 Downloaded transaction report (${rows.length} records)`)
  }

  const totalSettled = rows.filter((c) => c.status === 'Paid').reduce((acc, c) => acc + c.qty * c.price, 0)
  const speechPage = `Payment and contract records. Total settled payments: ₹${totalSettled.toLocaleString('en-IN')}. Showing ${rows.length} auto-synced transaction entries.`

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle
          title="Payment & Commercial Contract Records"
          subtitle="Auto-synced ledger of crop sales, transport bookings, live bid settlements & automated invoices."
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={downloadCsvReport} className="text-xs py-2">
            <FileSpreadsheet className="h-4 w-4" /> Export Transaction Report (CSV)
          </Button>
          <ReadAloud label="Payment Ledger" text={speechPage} />
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border shadow-sm" style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="text-xs uppercase tracking-wider" style={{ background: 'var(--surface-muted)', color: 'var(--text-secondary)' }}>
            <tr>
              <th className="p-3.5">Counterparty / Type</th>
              <th>Crop</th>
              <th>Quantity</th>
              <th>Rate (₹/q)</th>
              <th>Total Amount</th>
              <th>Deal Date</th>
              <th>Payment Status</th>
              <th className="text-right pr-4">Invoice</th>
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {rows.map((c) => {
              const totalAmount = c.qty * c.price
              const isPaid = c.status === 'Paid'
              return (
                <tr key={c.id}>
                  <td className="p-3.5">
                    <div className="flex items-center gap-2">
                      {c.type === 'transport' ? <Truck className="h-4 w-4 shrink-0" style={{ color: 'var(--info)' }} /> : <Wheat className="h-4 w-4 shrink-0" style={{ color: 'var(--primary)' }} />}
                      <div>
                        <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>{c.buyer}</p>
                        <p className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                          {c.invoiceNo || `INV-KS-${String(c.id).toUpperCase()}`}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td>{cropName(c.cropId)}</td>
                  <td>{c.qty} q</td>
                  <td className="ks-price">₹{Number(c.price).toLocaleString('en-IN')}</td>
                  <td className="font-bold ks-price" style={{ color: 'var(--primary)' }}>₹{totalAmount.toLocaleString('en-IN')}</td>
                  <td style={{ color: 'var(--text-muted)' }}>{c.date}</td>
                  <td>
                    <Badge tone={isPaid ? 'success' : 'warning'}>
                      {c.status}
                    </Badge>
                  </td>
                  <td className="p-3.5 text-right space-x-2">
                    <Button variant="ghost" className="text-xs py-1 px-2.5" onClick={() => setSelectedReceipt(c)}>
                      <FileText className="h-3.5 w-3.5" /> Invoice
                    </Button>
                    <Button variant="secondary" className="text-xs py-1 px-2.5" onClick={() => downloadTxt(c)}>
                      <Download className="h-3.5 w-3.5" />
                    </Button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Automated Invoice Modal */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" onClick={() => setSelectedReceipt(null)}>
          <div
            className="w-full max-w-lg rounded-2xl border p-6 shadow-2xl space-y-4"
            style={{ background: 'var(--surface)', color: 'var(--text-primary)', borderColor: 'var(--border)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <Badge tone="success">AUTOMATED TAX / COMMERCIAL INVOICE</Badge>
                <h2 className="font-display text-xl font-bold mt-2">KisanSetu Settlement Invoice</h2>
                <p className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                  {selectedReceipt.invoiceNo || `INV-KS-${String(selectedReceipt.id).toUpperCase()}`} · {selectedReceipt.date}
                </p>
              </div>
              <button onClick={() => setSelectedReceipt(null)} style={{ color: 'var(--text-muted)' }}>
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-xl border p-4 space-y-2 text-sm" style={{ background: 'var(--surface-muted)', borderColor: 'var(--border)' }}>
              <div className="flex justify-between"><span style={{ color: 'var(--text-muted)' }}>Farmer</span><strong>{user?.name || 'Farmer'}</strong></div>
              <div className="flex justify-between"><span style={{ color: 'var(--text-muted)' }}>Counterparty</span><strong>{selectedReceipt.buyer}</strong></div>
              <div className="flex justify-between"><span style={{ color: 'var(--text-muted)' }}>Commodity</span><strong>{cropName(selectedReceipt.cropId)}</strong></div>
              <div className="flex justify-between"><span style={{ color: 'var(--text-muted)' }}>Quantity × Rate</span><strong>{selectedReceipt.qty} q × ₹{selectedReceipt.price}/q</strong></div>
              <div className="flex justify-between"><span style={{ color: 'var(--text-muted)' }}>Platform Fee</span><strong style={{ color: 'var(--success-text)' }}>₹0 (Free for Farmers)</strong></div>
              <div className="flex justify-between pt-2 border-t text-base font-bold" style={{ borderColor: 'var(--border)' }}>
                <span>Total Amount</span>
                <span className="ks-price" style={{ color: 'var(--primary)' }}>₹{(selectedReceipt.qty * selectedReceipt.price).toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div className="flex gap-3">
              <Button variant="ghost" className="flex-1" onClick={() => window.print()}>
                <Printer className="h-4 w-4" /> Print / Save PDF
              </Button>
              <Button className="flex-1" onClick={() => downloadTxt(selectedReceipt)}>
                <Download className="h-4 w-4" /> Download Memo
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
