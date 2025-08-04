import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export interface InvoiceItemField {
  id: string;
  name: string;
  label: string;
  type: 'text' | 'number' | 'date';
  required?: boolean;
  display_order: number;
}

interface InvoiceItemFieldManagerProps {
  onFieldsChange: (fields: InvoiceItemField[]) => void;
}

const InvoiceItemFieldManager = ({ onFieldsChange }: InvoiceItemFieldManagerProps) => {
  // Default fields that should always be present
  const defaultFields: InvoiceItemField[] = [
    { id: 'qty', name: 'quantity', label: 'Qty', type: 'number', required: true, display_order: 1 },
    { id: 'price', name: 'unitPrice', label: 'Unit Price', type: 'number', required: true, display_order: 2 },
    { id: 'amount', name: 'amount', label: 'Amount', type: 'number', required: true, display_order: 3 }
  ];

  // Optional fields that can be added/removed
  const [optionalFields] = useState<InvoiceItemField[]>([
    { id: 'date', name: 'date', label: 'Date', type: 'date', required: false, display_order: 0 },
    { id: 'orderId', name: 'orderId', label: 'Order ID', type: 'text', required: false, display_order: 0 },
    { id: 'description', name: 'description', label: 'Description', type: 'text', required: false, display_order: 0 }
  ]);

  const [activeFields, setActiveFields] = useState<string[]>(['date', 'orderId', 'description']);

  useEffect(() => {
    // Combine default fields with active optional fields
    const currentFields = [
      ...optionalFields.filter(field => activeFields.includes(field.id)),
      ...defaultFields
    ].sort((a, b) => a.display_order - b.display_order);
    
    onFieldsChange(currentFields);
  }, [activeFields, onFieldsChange]);

  const toggleOptionalField = (fieldId: string) => {
    setActiveFields(prev => 
      prev.includes(fieldId) 
        ? prev.filter(id => id !== fieldId)
        : [...prev, fieldId]
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Invoice Item Fields</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Default Fields (always shown) */}
        <div>
          <h4 className="font-medium mb-2">Required Fields</h4>
          <div className="space-y-2">
            {defaultFields.map((field) => (
              <div key={field.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                <span className="font-medium">{field.label}</span>
                <span className="text-sm text-gray-500">Required</span>
              </div>
            ))}
          </div>
        </div>

        {/* Optional Fields */}
        <div>
          <h4 className="font-medium mb-2">Optional Fields</h4>
          <div className="space-y-2">
            {optionalFields.map((field) => (
              <div key={field.id} className="flex items-center justify-between p-2 border rounded">
                <span>{field.label}</span>
                <Button
                  size="sm"
                  variant={activeFields.includes(field.id) ? "default" : "outline"}
                  onClick={() => toggleOptionalField(field.id)}
                >
                  {activeFields.includes(field.id) ? "Hide" : "Show"}
                </Button>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default InvoiceItemFieldManager;