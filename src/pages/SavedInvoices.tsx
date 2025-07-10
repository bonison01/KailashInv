import { useState, useEffect, createRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import Navbar from "@/components/Navbar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "@/hooks/use-toast";
import { ArrowLeft, Download, Eye } from "lucide-react";
import InvoicePreview from "@/components/InvoicePreview";
import {
  Dialog,
  DialogContent,
  DialogHeader,
} from "@/components/ui/dialog";
import type { Invoice } from "@/pages/Invoices";
import html2pdf from "html2pdf.js";

interface SavedInvoice {
  id: string;
  invoice_number: string;
  date: string;
  customer_name: string;
  customer_email: string;
  customer_address: string;
  total: number;
  business_name: string;
  items: any[];
  subtotal: number;
  tax_rate: number;
  tax_amount: number;
  discount: number;
  payment_instructions: string;
  thank_you_note: string;
  created_at: string;
}

const SavedInvoices = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [invoices, setInvoices] = useState<SavedInvoice[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showPreview, setShowPreview] = useState(false);
  const [shouldDownload, setShouldDownload] = useState(false);

  const [businessName, setBusinessName] = useState<string>("");
  const [businessAddress, setBusinessAddress] = useState<string>("");
  const [businessPhone, setBusinessPhone] = useState<string>("");
  const [sealUrl, setSealUrl] = useState<string>("");
  const [signatureUrl, setSignatureUrl] = useState<string>("");

  const hiddenInvoiceRef = createRef<HTMLDivElement>();

  useEffect(() => {
    if (user) {
      fetchBusinessSettings();
      fetchSavedInvoices();
    }
  }, [user]);

  const fetchBusinessSettings = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from("business_settings")
        .select("*")
        .eq("user_id", user.id)
        .single();
      if (error && error.code !== "PGRST116") throw error;
      if (data) {
        setBusinessName(data.business_name || "");
        setBusinessAddress(data.business_address || "");
        setBusinessPhone(data.business_phone || "");
        setSealUrl(data.seal_url || "");
        setSignatureUrl(data.signature_url || "");
      }
    } catch (error) {
      console.error("Error fetching business settings:", error);
      toast({
        title: "Error",
        description: "Failed to load business settings.",
        variant: "destructive",
      });
    }
  };

  const fetchSavedInvoices = async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("saved_invoices")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;

      const processedData = (data || []).map((invoice) => ({
        ...invoice,
        items: Array.isArray(invoice.items)
          ? invoice.items
          : typeof invoice.items === "string"
            ? JSON.parse(invoice.items)
            : [],
      }));

      setInvoices(processedData);
    } catch (error) {
      console.error("Error fetching saved invoices:", error);
      toast({
        title: "Error",
        description: "Failed to load saved invoices.",
        variant: "destructive",
      });
    }
    setIsLoading(false);
  };

  const convertToInvoice = (savedInvoice: SavedInvoice): Invoice => ({
    id: savedInvoice.id,
    invoiceNumber: savedInvoice.invoice_number,
    date: savedInvoice.date,
    customer: {
      id: "",
      name: savedInvoice.customer_name,
      email: savedInvoice.customer_email,
      address: savedInvoice.customer_address,
    },
    items: savedInvoice.items || [],
    subtotal: savedInvoice.subtotal,
    taxRate: savedInvoice.tax_rate,
    taxAmount: savedInvoice.tax_amount,
    discountType: "fixed",
    discountValue: savedInvoice.discount,
    discountAmount: savedInvoice.discount,
    total: savedInvoice.total,
    paymentInstructions: savedInvoice.payment_instructions || "",
    thankYouNote: savedInvoice.thank_you_note || "",
  });

  const viewInvoice = (invoice: SavedInvoice) => {
    setSelectedInvoice(convertToInvoice(invoice));
    setShowPreview(true);
  };

  const downloadInvoice = (invoice: SavedInvoice) => {
    setSelectedInvoice(convertToInvoice(invoice));
    setShouldDownload(true);
  };

  // PDF Generation with image preload
  useEffect(() => {
    const generatePDF = async () => {
      if (!hiddenInvoiceRef.current || !selectedInvoice) return;

      const images = hiddenInvoiceRef.current.querySelectorAll("img");
      try {
        await Promise.all(
          Array.from(images).map(
            (img) =>
              new Promise<void>((resolve, reject) => {
                if (img.complete && img.naturalHeight !== 0) {
                  resolve();
                } else {
                  img.onload = () => resolve();
                  img.onerror = () => reject();
                }
              })
          )
        );

        await html2pdf()
          .set({
            margin: [10, 10, 10, 10],
            filename: `Invoice-${selectedInvoice.invoiceNumber}.pdf`,
            image: { type: "jpeg", quality: 0.98 },
            html2canvas: { 
              scale: 2, 
              useCORS: true, 
              logging: false,
              height: window.innerHeight,
              width: window.innerWidth,
              scrollX: 0,
              scrollY: 0
            },
            jsPDF: { 
              unit: "mm", 
              format: "a4", 
              orientation: "portrait",
              compress: true
            },
            pagebreak: { 
              mode: ['avoid-all', 'css', 'legacy'],
              before: '.page-break-before',
              after: '.page-break-after',
              avoid: ['tr', 'td', 'th', 'img']
            },
          })
          .from(hiddenInvoiceRef.current)
          .save();

        setShouldDownload(false);
      } catch (error) {
        console.error("PDF generation failed:", error);
        toast({
          title: "Error",
          description: "Failed to generate PDF. Images may not have loaded.",
          variant: "destructive",
        });
        setShouldDownload(false);
      }
    };

    if (shouldDownload) {
      generatePDF();
    }
  }, [shouldDownload, hiddenInvoiceRef, selectedInvoice]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Loading saved invoices...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-purple-50">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center gap-4 mb-8">
          <Button onClick={() => navigate("/")} variant="outline" size="sm">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-green-600 to-purple-600">
              Saved Invoices
            </h1>
            <p className="text-gray-600">View and download your saved invoices</p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Your Invoices</CardTitle>
            <CardDescription>
              {invoices.length} saved invoice{invoices.length !== 1 ? "s" : ""}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {invoices.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <p>No saved invoices yet.</p>
                <Button
                  onClick={() => navigate("/invoices")}
                  className="mt-4"
                  variant="outline"
                >
                  Create Your First Invoice
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Invoice #</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invoices.map((invoice) => (
                      <TableRow key={invoice.id}>
                        <TableCell>{invoice.invoice_number}</TableCell>
                        <TableCell>{invoice.date}</TableCell>
                        <TableCell>{invoice.customer_name}</TableCell>
                        <TableCell>₹{invoice.total.toFixed(2)}</TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" onClick={() => viewInvoice(invoice)}>
                              <Eye className="w-4 h-4 mr-1" /> View
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => downloadInvoice(invoice)}>
                              <Download className="w-4 h-4 mr-1" /> Download
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Invoice Preview Dialog */}
        <Dialog open={showPreview} onOpenChange={setShowPreview}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader />
            {selectedInvoice && (
              <InvoicePreview
                invoice={selectedInvoice}
                businessName={businessName}
                businessAddress={businessAddress}
                businessPhone={businessPhone}
                sealUrl={sealUrl}
                signatureUrl={signatureUrl}
                isPrint={true}
              />
            )}
          </DialogContent>
        </Dialog>

        {/* Hidden Invoice for PDF Generation */}
        <div
          style={{
            position: "absolute",
            left: "-9999px",
            top: "-9999px",
            width: "210mm",
            minHeight: "297mm",
            backgroundColor: "white",
            padding: "10mm",
            boxSizing: "border-box",
            fontFamily: "Arial, sans-serif",
            fontSize: "12px",
            lineHeight: "1.4",
            color: "#000000",
            overflow: "visible",
            pageBreakInside: "auto",
          }}
        >
          <div 
            ref={hiddenInvoiceRef}
            style={{
              width: "100%",
              minHeight: "100%",
              backgroundColor: "white",
              position: "relative",
              pageBreakInside: "auto",
            }}
          >
            {selectedInvoice && (
              <div style={{
                backgroundColor: "white",
                padding: "6mm",
                border: "1px solid #e5e7eb",
                borderRadius: "8px",
                fontFamily: "Arial, sans-serif",
                fontSize: "12px",
                lineHeight: "1.4",
                color: "#000000",
                pageBreakInside: "auto",
              }}>
                {/* Header */}
                <div style={{ borderBottom: "1px solid #e5e7eb", paddingBottom: "6mm", marginBottom: "6mm" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div>
                      <h1 style={{ fontSize: "24px", fontWeight: "bold", color: "#111827", margin: "0", marginBottom: "4px" }}>INVOICE</h1>
                      <p style={{ color: "#6b7280", margin: "0" }}>#{selectedInvoice.invoiceNumber}</p>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: "18px", fontWeight: "600", marginBottom: "4px" }}>{businessName}</div>
                      {businessAddress && (
                        <div style={{ fontSize: "12px", color: "#6b7280", marginTop: "4px", whiteSpace: "pre-line" }}>{businessAddress}</div>
                      )}
                      {businessPhone && (
                        <div style={{ fontSize: "12px", color: "#6b7280" }}>{businessPhone}</div>
                      )}
                      <div style={{ fontSize: "12px", color: "#6b7280", marginTop: "8px" }}>Date: {selectedInvoice.date}</div>
                    </div>
                  </div>
                </div>

                {/* Customer Info */}
                {selectedInvoice.customer && (
                  <div style={{ borderBottom: "1px solid #e5e7eb", paddingBottom: "6mm", marginBottom: "6mm" }}>
                    <h3 style={{ fontWeight: "600", marginBottom: "8px", margin: "0 0 8px 0" }}>Bill To:</h3>
                    <div style={{ fontSize: "12px" }}>
                      <div style={{ fontWeight: "500", marginBottom: "2px" }}>{selectedInvoice.customer.name}</div>
                      <div style={{ marginBottom: "2px" }}>{selectedInvoice.customer.email}</div>
                      {selectedInvoice.customer.address && (
                        <div style={{ marginTop: "4px", whiteSpace: "pre-line" }}>{selectedInvoice.customer.address}</div>
                      )}
                    </div>
                  </div>
                )}

                {/* Items Table */}
                {selectedInvoice.items.length > 0 && (
                  <div style={{ marginBottom: "6mm", pageBreakInside: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px" }}>
                      <thead>
                        <tr style={{ backgroundColor: "#f9fafb" }}>
                          <th style={{ border: "1px solid #e5e7eb", padding: "8px 4px", textAlign: "left", fontSize: "10px" }}>SL No.</th>
                          <th style={{ border: "1px solid #e5e7eb", padding: "8px 4px", textAlign: "left", fontSize: "10px" }}>Date</th>
                          <th style={{ border: "1px solid #e5e7eb", padding: "8px 4px", textAlign: "left", fontSize: "10px" }}>Order ID</th>
                          <th style={{ border: "1px solid #e5e7eb", padding: "8px 4px", textAlign: "left", fontSize: "10px" }}>Description</th>
                          <th style={{ border: "1px solid #e5e7eb", padding: "8px 4px", textAlign: "left", fontSize: "10px" }}>Qty</th>
                          <th style={{ border: "1px solid #e5e7eb", padding: "8px 4px", textAlign: "left", fontSize: "10px" }}>Unit Price</th>
                          <th style={{ border: "1px solid #e5e7eb", padding: "8px 4px", textAlign: "right", fontSize: "10px" }}>Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedInvoice.items.map((item, index) => (
                          <tr key={item.id} style={{ pageBreakInside: "avoid" }}>
                            <td style={{ border: "1px solid #e5e7eb", padding: "6px 4px", fontSize: "10px" }}>{index + 1}</td>
                            <td style={{ border: "1px solid #e5e7eb", padding: "6px 4px", fontSize: "10px" }}>{item.date}</td>
                            <td style={{ border: "1px solid #e5e7eb", padding: "6px 4px", fontSize: "10px" }}>{item.orderId}</td>
                            <td style={{ border: "1px solid #e5e7eb", padding: "6px 4px", fontSize: "10px" }}>{item.description}</td>
                            <td style={{ border: "1px solid #e5e7eb", padding: "6px 4px", fontSize: "10px" }}>{item.quantity}</td>
                            <td style={{ border: "1px solid #e5e7eb", padding: "6px 4px", fontSize: "10px" }}>
                              <span style={{ display: "inline-flex", alignItems: "baseline" }}>
                                ₹<span style={{ marginLeft: "2px" }}>{item.unitPrice.toFixed(2)}</span>
                              </span>
                            </td>
                            <td style={{ border: "1px solid #e5e7eb", padding: "6px 4px", fontSize: "10px", textAlign: "right" }}>
                              <span style={{ display: "inline-flex", alignItems: "baseline", justifyContent: "flex-end" }}>
                                ₹<span style={{ marginLeft: "2px" }}>{(item.quantity * item.unitPrice).toFixed(2)}</span>
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Totals */}
                <div style={{ borderTop: "1px solid #e5e7eb", paddingTop: "6mm", marginBottom: "6mm" }}>
                  <div style={{ display: "flex", justifyContent: "flex-end" }}>
                    <div style={{ width: "250px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                        <span>Subtotal:</span>
                        <span style={{ display: "inline-flex", alignItems: "baseline" }}>
                          ₹<span style={{ marginLeft: "2px" }}>{selectedInvoice.subtotal.toFixed(2)}</span>
                        </span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                        <span>Tax ({selectedInvoice.taxRate}%):</span>
                        <span style={{ display: "inline-flex", alignItems: "baseline" }}>
                          ₹<span style={{ marginLeft: "2px" }}>{selectedInvoice.taxAmount.toFixed(2)}</span>
                        </span>
                      </div>
                      {selectedInvoice.discountAmount > 0 && (
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                          <span>Discount:</span>
                          <span style={{ display: "inline-flex", alignItems: "baseline" }}>
                            -₹<span style={{ marginLeft: "2px" }}>{selectedInvoice.discountAmount.toFixed(2)}</span>
                          </span>
                        </div>
                      )}
                      <div style={{ display: "flex", justifyContent: "space-between", fontWeight: "bold", fontSize: "16px", borderTop: "1px solid #e5e7eb", paddingTop: "8px" }}>
                        <span>Total:</span>
                        <span style={{ display: "inline-flex", alignItems: "baseline" }}>
                          ₹<span style={{ marginLeft: "2px" }}>{selectedInvoice.total.toFixed(2)}</span>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div style={{ borderTop: "1px solid #e5e7eb", paddingTop: "6mm", position: "relative", pageBreakInside: "avoid" }}>
                  {/* Seal */}
                  {sealUrl && (
                    <div style={{ 
                      position: "absolute", 
                      top: "-50px", 
                      left: "50%", 
                      transform: "translateX(-50%)", 
                      zIndex: "50",
                      width: "200px",
                      height: "200px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center"
                    }}>
                      <img
                        src={sealUrl}
                        alt="Business Seal"
                        style={{ 
                          width: "200px", 
                          height: "200px", 
                          objectFit: "contain",
                          opacity: "0.9"
                        }}
                      />
                    </div>
                  )}

                  {/* Main Content */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", position: "relative", zIndex: "10" }}>
                    {/* Left Column */}
                    <div style={{ flex: "1", marginRight: "32px" }}>
                      {selectedInvoice.paymentInstructions && (
                        <div style={{ marginBottom: "16px" }}>
                          <h4 style={{ fontWeight: "600", marginBottom: "8px", margin: "0 0 8px 0" }}>Payment Instructions:</h4>
                          <p style={{ fontSize: "12px", color: "#6b7280", whiteSpace: "pre-line", margin: "0" }}>{selectedInvoice.paymentInstructions}</p>
                        </div>
                      )}

                      <div style={{ marginBottom: "16px" }}>
                        <h4 style={{ fontWeight: "600", marginBottom: "4px", margin: "0 0 4px 0" }}>Payment UPI:</h4>
                        <p style={{ fontSize: "12px", color: "#374151", margin: "0" }}>nilakumar888-1@oksbi</p>
                      </div>

                      <div>
                        <h4 style={{ fontWeight: "600", marginBottom: "4px", margin: "0 0 4px 0" }}>Bank Details:</h4>
                        <p style={{ fontSize: "12px", color: "#374151", whiteSpace: "pre-line", margin: "0" }}>
                          JUSTMATENG SERVICE PRIVATE LIMITED{"\n"}A/C No: 43261950171{"\n"}IFSC: SBIN0005320
                        </p>
                      </div>
                    </div>

                    {/* Right Column - Signature */}
                    {signatureUrl && (
                      <div style={{ width: "250px", textAlign: "center", position: "relative" }}>
                        <div style={{ position: "relative", height: "160px", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
                          <img
                            src={signatureUrl}
                            alt="Signature"
                            style={{ 
                              position: "absolute", 
                              top: "0", 
                              left: "50%", 
                              transform: "translateX(-50%)", 
                              objectFit: "contain", 
                              width: "200px", 
                              height: "130px", 
                              opacity: "0.9" 
                            }}
                          />
                          <p style={{ fontSize: "10px", color: "#6b7280", zIndex: "10", margin: "0" }}>Authorized Signature</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Thank You Note */}
                  {selectedInvoice.thankYouNote && (
                    <div style={{ marginTop: "24px" }}>
                      <p style={{ fontSize: "12px", color: "#6b7280", whiteSpace: "pre-line", margin: "0" }}>{selectedInvoice.thankYouNote}</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SavedInvoices;
