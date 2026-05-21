import { forwardRef } from 'react'
import { formatDate, formatCurrency } from '@/lib/utils'

interface SaleItem {
  _id?: string
  code: string
  name: string
  sellingPrice: number
  saleQty: number
}

interface Sale {
  _id: string
  invoiceNo: number
  cart: SaleItem[]
  customer: { id: string | null; name: string; mobile: string }
  imei?: string
  discount: number
  total: number
  finalTotal: number
  paymentMethod: string
  status: string
  user?: { firstName: string }
  createdAt: string
}

interface Props {
  sale: Sale
  shopName?: string
  shopAddress?: string
  shopPhone?: string
}

export const ThermalReceipt = forwardRef<HTMLDivElement, Props>(
  ({ sale, shopName = 'ManuFlow Shop', shopAddress = 'No. 1, Main Street', shopPhone = '011-XXXXXXX' }, ref) => {
    const discountAmt = sale.total - sale.finalTotal

    return (
      <div
        ref={ref}
        className="thermal-receipt"
        style={{
          width: '80mm',
          fontFamily: "'Courier New', Courier, monospace",
          fontSize: '12px',
          color: '#000',
          backgroundColor: '#fff',
          padding: '4mm 4mm',
          lineHeight: '1.4',
        }}
      >
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '8px' }}>
          <div style={{ fontSize: '16px', fontWeight: 'bold', letterSpacing: '2px' }}>
            {shopName}
          </div>
          <div style={{ fontSize: '11px', marginTop: '2px' }}>{shopAddress}</div>
          <div style={{ fontSize: '11px' }}>Tel: {shopPhone}</div>
          <div style={{ borderBottom: '1px dashed #000', margin: '6px 0' }} />
        </div>

        {/* Invoice info */}
        <div style={{ marginBottom: '6px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Invoice #:</span>
            <span style={{ fontWeight: 'bold' }}>INV-{String(sale.invoiceNo).padStart(4, '0')}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Date:</span>
            <span>{formatDate(sale.createdAt)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Time:</span>
            <span>{new Date(sale.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
          {sale.user?.firstName && (
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Cashier:</span>
              <span>{sale.user.firstName}</span>
            </div>
          )}
        </div>

        {/* Customer */}
        {sale.customer?.name !== 'Walk-in' && (
          <>
            <div style={{ borderBottom: '1px dashed #000', margin: '6px 0' }} />
            <div style={{ marginBottom: '6px' }}>
              <div style={{ fontWeight: 'bold', marginBottom: '2px' }}>CUSTOMER</div>
              <div>{sale.customer.name}</div>
              {sale.customer.mobile !== 'N/A' && <div>Tel: {sale.customer.mobile}</div>}
            </div>
          </>
        )}

        {/* IMEI */}
        {sale.imei && (
          <div style={{ marginBottom: '4px', fontSize: '11px' }}>
            IMEI: {sale.imei}
          </div>
        )}

        {/* Items header */}
        <div style={{ borderBottom: '1px dashed #000', margin: '6px 0' }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', marginBottom: '4px' }}>
          <span style={{ flex: 2 }}>ITEM</span>
          <span style={{ textAlign: 'center', flex: 1 }}>QTY</span>
          <span style={{ textAlign: 'right', flex: 1 }}>PRICE</span>
          <span style={{ textAlign: 'right', flex: 1 }}>TOTAL</span>
        </div>
        <div style={{ borderBottom: '1px dashed #000', marginBottom: '4px' }} />

        {/* Items */}
        {sale.cart.map((item, i) => (
          <div key={i} style={{ marginBottom: '4px' }}>
            <div style={{ fontSize: '11px', color: '#333' }}>{item.name}</div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ flex: 2, fontSize: '10px', color: '#666' }}>{item.code}</span>
              <span style={{ textAlign: 'center', flex: 1 }}>{item.saleQty}</span>
              <span style={{ textAlign: 'right', flex: 1 }}>
                {formatCurrency(item.sellingPrice).replace('$', 'Rs.')}
              </span>
              <span style={{ textAlign: 'right', flex: 1, fontWeight: 'bold' }}>
                {formatCurrency(item.sellingPrice * item.saleQty).replace('$', 'Rs.')}
              </span>
            </div>
          </div>
        ))}

        {/* Totals */}
        <div style={{ borderTop: '1px dashed #000', marginTop: '6px', paddingTop: '6px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Subtotal:</span>
            <span>{formatCurrency(sale.total).replace('$', 'Rs.')}</span>
          </div>
          {discountAmt > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#c00' }}>
              <span>Discount ({sale.discount}%):</span>
              <span>- {formatCurrency(discountAmt).replace('$', 'Rs.')}</span>
            </div>
          )}
          <div style={{
            display: 'flex', justifyContent: 'space-between',
            fontWeight: 'bold', fontSize: '14px',
            borderTop: '1px solid #000', marginTop: '4px', paddingTop: '4px'
          }}>
            <span>TOTAL:</span>
            <span>{formatCurrency(sale.finalTotal).replace('$', 'Rs.')}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px' }}>
            <span>Payment:</span>
            <span style={{ textTransform: 'capitalize', fontWeight: 'bold' }}>{sale.paymentMethod}</span>
          </div>
          {sale.status === 'pending' && (
            <div style={{
              textAlign: 'center', marginTop: '6px',
              border: '1px solid #c00', padding: '3px',
              color: '#c00', fontWeight: 'bold', fontSize: '11px'
            }}>
              ⚠ CREDIT SALE — PAYMENT PENDING
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ borderTop: '1px dashed #000', margin: '8px 0 4px' }} />
        <div style={{ textAlign: 'center', fontSize: '11px' }}>
          <div>Thank you for your purchase!</div>
          <div style={{ marginTop: '2px', color: '#555' }}>Goods sold are not returnable</div>
          <div style={{ marginTop: '2px', color: '#555' }}>unless defective</div>
        </div>

        {/* Cut line */}
        <div style={{
          borderTop: '1px dashed #000',
          marginTop: '10px',
          paddingTop: '4px',
          textAlign: 'center',
          fontSize: '10px',
          color: '#999',
          letterSpacing: '3px'
        }}>
          ✂ - - - - - - - - - - - - - - - - -
        </div>
      </div>
    )
  }
)

ThermalReceipt.displayName = 'ThermalReceipt'
