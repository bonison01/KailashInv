import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Trash2, GripVertical } from "lucide-react";

interface InvoiceField {
  id: string;
  name: string;
  label: string;
  type: 'text' | 'number' | 'date';
  value: any;
  required?: boolean;
}

interface DynamicInvoiceFieldsProps {
  fields: InvoiceField[];
  onFieldsChange: (fields: InvoiceField[]) => void;
}

const DynamicInvoiceFields = ({ fields, onFieldsChange }: DynamicInvoiceFieldsProps) => {
  const [newFieldName, setNewFieldName] = useState("");

  const addField = () => {
    if (!newFieldName.trim()) return;

    const newField: InvoiceField = {
      id: Date.now().toString(),
      name: newFieldName.toLowerCase().replace(/\s+/g, '_'),
      label: newFieldName,
      type: 'text',
      value: '',
      required: false
    };

    onFieldsChange([...fields, newField]);
    setNewFieldName("");
  };

  const removeField = (fieldId: string) => {
    onFieldsChange(fields.filter(field => field.id !== fieldId));
  };

  const updateFieldValue = (fieldId: string, value: any) => {
    onFieldsChange(fields.map(field => 
      field.id === fieldId ? { ...field, value } : field
    ));
  };

  const updateFieldType = (fieldId: string, type: 'text' | 'number' | 'date') => {
    onFieldsChange(fields.map(field => 
      field.id === fieldId ? { ...field, type, value: '' } : field
    ));
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Additional Fields</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Existing fields */}
        {fields.map((field) => (
          <div key={field.id} className="flex items-center gap-3 p-3 border rounded-lg">
            <GripVertical className="w-4 h-4 text-gray-400" />
            <div className="flex-1">
              <Label htmlFor={field.id}>{field.label}</Label>
              {field.type === 'number' ? (
                <Input
                  id={field.id}
                  type="number"
                  value={field.value}
                  onChange={(e) => updateFieldValue(field.id, parseFloat(e.target.value) || 0)}
                  placeholder={`Enter ${field.label.toLowerCase()}`}
                />
              ) : field.type === 'date' ? (
                <Input
                  id={field.id}
                  type="date"
                  value={field.value}
                  onChange={(e) => updateFieldValue(field.id, e.target.value)}
                />
              ) : (
                <Input
                  id={field.id}
                  value={field.value}
                  onChange={(e) => updateFieldValue(field.id, e.target.value)}
                  placeholder={`Enter ${field.label.toLowerCase()}`}
                />
              )}
            </div>
            <select
              value={field.type}
              onChange={(e) => updateFieldType(field.id, e.target.value as 'text' | 'number' | 'date')}
              className="border rounded px-2 py-1 text-sm"
            >
              <option value="text">Text</option>
              <option value="number">Number</option>
              <option value="date">Date</option>
            </select>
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

        {/* Add new field */}
        <div className="border-t pt-4 flex gap-2">
          <Input
            placeholder="Field name (e.g., Purchase Order Number)"
            value={newFieldName}
            onChange={(e) => setNewFieldName(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && addField()}
          />
          <Button onClick={addField} size="sm" variant="outline">
            <Plus className="w-4 h-4 mr-2" />
            Add Field
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default DynamicInvoiceFields;
