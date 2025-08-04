import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Trash2, Edit3 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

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
  const { user } = useAuth();
  const [fields, setFields] = useState<InvoiceItemField[]>([]);
  const [editingField, setEditingField] = useState<InvoiceItemField | null>(null);
  const [newField, setNewField] = useState({
    name: "",
    label: "",
    type: "text" as 'text' | 'number' | 'date',
    required: false
  });

  // Default fields that should always be present
  const defaultFields: InvoiceItemField[] = [
    { id: 'qty', name: 'quantity', label: 'Qty', type: 'number', required: true, display_order: 1 },
    { id: 'price', name: 'unitPrice', label: 'Unit Price', type: 'number', required: true, display_order: 2 },
    { id: 'amount', name: 'amount', label: 'Amount', type: 'number', required: true, display_order: 3 }
  ];

  // Optional fields that can be added/removed
  const [optionalFields, setOptionalFields] = useState<InvoiceItemField[]>([
    { id: 'date', name: 'date', label: 'Date', type: 'date', required: false, display_order: 0 },
    { id: 'orderId', name: 'orderId', label: 'Order ID', type: 'text', required: false, display_order: 0 },
    { id: 'description', name: 'description', label: 'Description', type: 'text', required: false, display_order: 0 }
  ]);

  const [activeFields, setActiveFields] = useState<string[]>(['date', 'orderId', 'description']);

  useEffect(() => {
    loadFields();
  }, [user]);

  useEffect(() => {
    // Combine default fields with active optional fields and any custom fields
    const currentFields = [
      ...optionalFields.filter(field => activeFields.includes(field.id)),
      ...defaultFields,
      ...fields
    ].sort((a, b) => a.display_order - b.display_order);
    
    onFieldsChange(currentFields);
  }, [activeFields, fields]);

  const loadFields = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('invoice_item_field_definitions')
        .select('*')
        .eq('user_id', user.id)
        .order('display_order');

      if (error) throw error;

      const customFields = data?.map(field => ({
        id: field.id,
        name: field.field_name,
        label: field.field_label,
        type: field.field_type as 'text' | 'number' | 'date',
        required: field.is_required,
        display_order: field.display_order
      })) || [];

      setFields(customFields);
    } catch (error) {
      console.error('Error loading fields:', error);
    }
  };

  const addField = async () => {
    if (!user || !newField.label) {
      toast({
        title: "Error",
        description: "Field label is required",
        variant: "destructive",
      });
      return;
    }

    const fieldName = newField.name || newField.label.toLowerCase().replace(/\s+/g, '_');
    const maxOrder = Math.max(...fields.map(f => f.display_order), ...defaultFields.map(f => f.display_order), 0);

    try {
      const { error } = await supabase
        .from('invoice_item_field_definitions')
        .insert({
          user_id: user.id,
          field_name: fieldName,
          field_type: newField.type,
          field_label: newField.label,
          is_required: newField.required,
          display_order: maxOrder + 1
        });

      if (error) throw error;

      setNewField({
        name: "",
        label: "",
        type: "text",
        required: false
      });
      loadFields();
      toast({
        title: "Success",
        description: "Custom field added successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add custom field",
        variant: "destructive",
      });
    }
  };

  const removeField = async (fieldId: string) => {
    try {
      const { error } = await supabase
        .from('invoice_item_field_definitions')
        .delete()
        .eq('id', fieldId);

      if (error) throw error;

      loadFields();
      toast({
        title: "Success",
        description: "Custom field removed successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to remove custom field",
        variant: "destructive",
      });
    }
  };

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

        {/* Custom Fields */}
        {fields.length > 0 && (
          <div>
            <h4 className="font-medium mb-2">Custom Fields</h4>
            <div className="space-y-2">
              {fields.map((field) => (
                <div key={field.id} className="flex items-center justify-between p-2 border rounded">
                  <div>
                    <span className="font-medium">{field.label}</span>
                    <span className="text-sm text-gray-500 ml-2">({field.type})</span>
                    {field.required && <span className="text-red-500 ml-1">*</span>}
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => removeField(field.id)}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Add Custom Field */}
        <div className="border-t pt-4 space-y-3">
          <h4 className="font-medium">Add Custom Field</h4>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="fieldLabel">Field Label</Label>
              <Input
                id="fieldLabel"
                placeholder="e.g., Product Code"
                value={newField.label}
                onChange={(e) => setNewField({ ...newField, label: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="fieldType">Field Type</Label>
              <select
                id="fieldType"
                value={newField.type}
                onChange={(e) => setNewField({ ...newField, type: e.target.value as 'text' | 'number' | 'date' })}
                className="border rounded px-2 py-1 text-sm w-full"
              >
                <option value="text">Text</option>
                <option value="number">Number</option>
                <option value="date">Date</option>
              </select>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="required"
              checked={newField.required}
              onChange={(e) => setNewField({ ...newField, required: e.target.checked })}
            />
            <Label htmlFor="required">Required field</Label>
          </div>
          <Button onClick={addField} size="sm" variant="outline">
            <Plus className="w-4 h-4 mr-2" />
            Add Field
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default InvoiceItemFieldManager;