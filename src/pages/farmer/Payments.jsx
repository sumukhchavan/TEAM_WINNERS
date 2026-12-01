import { useState } from 'react'
import { Download, FileText, CheckCircle2, Clock, X, Printer } from 'lucide-react'
import { Button, Card, PageTitle } from '../../components/ui'
import ReadAloud from '../../components/ReadAloud'
import { useApp } from '../../context/AppContext'

export default function Payments() {
  const { data, user, cropName } = useApp()
  const allContracts = data.contracts || []
  const userRows = allContracts.filter((c) => c.farmerId === user?.id || c.farmerId === user?.mobile || !c.farmerId)
  const rows = userRows.length > 0 ? userRows : allContracts
  const [selectedReceipt, setSelectedReceipt] = useState(null)

  const downloadTxt = (c) => {
    const text = `================================================
KISANSETU SMART MARKET ADVISOR
COMMERCIAL SETTLEMENT MEMO / DEAL RECEIPT
================================================
Transaction ID : ${c.id}
Date           : ${c.date}
Farmer Name    : ${user.name || 'Balwinder Singh'}
Buyer Name     : ${c.buyer}
Commodity      : ${cropName(c.cropId)}
Weight (Qty)   : ${c.qty} Quintals
Agreed Price   : ₹${c.price.toLocaleString('en-IN')} / Quintal
------------------------------------------------
Gross Total    : ₹${(c.qty * c.price).toLocaleString('en-IN')}
Settlement     : Direct DBT / APMC Escrow
Status         : ${c.status}
================================================
Source: KisanSetu Contract Ledger (Demo data)`

    const blob = new Blob([text], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `kisansetu-contract-${c.id}.txt`
    a.click()
  }

  const totalSettled = rows.filter((c) => c.status === 'Paid').reduce((acc, c) => acc + c.qty * c.price, 0)
  const speechPage = `Payment and contract records. Total settled payments: ₹${totalSettled.toLocaleString('en-IN')}. Showing ${rows.length} transaction entries.`

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle
          title="Payment & Commercial Contract Records"
          subtitle="Immutable ledger of direct buyer-farmer transactions, APMC arrivals, and digital settlement receipts."
        />
        <ReadAloud label="Payment Ledger" text={speechPage} />
      </div>

      <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-sm dark:border-stone-700 dark:bg-stone-900">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-stone-100 text-xs uppercase tracking-wider text-stone-600 dark:bg-stone-800 dark:text-stone-300">
            <tr>
              <th className="p-3.5">Buyer</th>
              <th>Crop</th>
              <th>Quantity</th>
              <th>Rate (₹/q)</th>
              <th>Total Amount</th>
              <th>Deal Date</th>
              <th>Payment Status</th>
              <th className="text-right pr-4">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-150 dark:divide-stone-800">
            {rows.map((c) => {
              const totalAmount = c.qty * c.price
              const isPaid = c.status === 'Paid'
              return (
                <tr key={c.id} className="hover:bg-stone-50/50 dark:hover:bg-stone-850">
                  <td className="p-3.5 font-semibold text-stone-900 dark:text-stone-100">
                    {c.buyer}
                  </td>
                  <td>{cropName(c.cropId)}</td>
                  <td>{c.qty} q</td>
                  <td>₹{c.price.toLocaleString('en-IN')}</td>
                  <td className="font-bold text-leaf">₹{totalAmount.toLocaleString('en-IN')}</td>
                  <td className="text-stone-500">{c.date}</td>
                  <td>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        isPaid
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                      }`}
                    >
                      {isPaid ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                      {c.status}
                    </span>
                  </td>
                  <td className="text-right pr-4">
                    <div className="flex justify-end gap-1.5">
                      <Button
                        variant="ghost"
                        className="text-xs py-1 px-2.5"
                        onClick={() => setSelectedReceipt(c)}
                      >
                        <FileText className="h-3.5 w-3.5" /> View
                      </Button>
                      <Button
                        variant="ghost"
                        className="text-xs py-1 px-2.5"
                        onClick={() => downloadTxt(c)}
                      >
                        <Download className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Styled Printable Receipt Modal */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl dark:bg-stone-900 border dark:border-stone-700">
            <button
              onClick={() => setSelectedReceipt(null)}
              className="absolute top-4 right-4 text-stone-400 hover:text-stone-600 dark:hover:text-stone-200"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="border-b pb-3 dark:border-stone-700">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Official Settlement Memo
              </span>
              <h3 className="font-display text-xl font-bold text-stone-900 dark:text-stone-100">
                KisanSetu Contract #{selectedReceipt.id}
              </h3>
              <p className="text-xs text-stone-500">Executed on {selectedReceipt.date}</p>
            </div>

            <div className="mt-4 space-y-2 text-xs text-stone-700 dark:text-stone-300">
              <div className="flex justify-between">
                <span className="text-stone-500">Buyer Entity:</span>
                <strong className="text-stone-900 dark:text-stone-100">{selectedReceipt.buyer}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Farmer Beneficiary:</span>
                <strong>{user.name || 'Balwinder Singh'}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Crop Commodity:</span>
                <strong>{cropName(selectedReceipt.cropId)}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Net Weight:</span>
                <strong>{selectedReceipt.qty} Quintals</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Unit Price:</span>
                <strong>₹{selectedReceipt.price.toLocaleString('en-IN')} / q</strong>
              </div>
              <div className="flex justify-between border-t pt-2 text-sm font-bold text-leaf dark:text-emerald-300">
                <span>Total Settlement:</span>
                <span className="font-display text-base">
                  ₹{(selectedReceipt.qty * selectedReceipt.price).toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between text-[11px] text-stone-500 pt-1">
                <span>Payment Mode:</span>
                <span>Direct Bank Transfer (Aadhaar DBT)</span>
              </div>
            </div>

            <div className="mt-5 flex gap-2 border-t pt-4 dark:border-stone-700">
              <Button
                className="w-full bg-leaf hover:bg-leaf-deep text-xs"
                onClick={() => downloadTxt(selectedReceipt)}
              >
                <Download className="h-4 w-4" /> Download Receipt (.txt)
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
