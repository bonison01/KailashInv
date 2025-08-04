import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface CustomField {
  id: string;
  field_name: string;
  field_type: string;
  field_label: string;
  is_required: boolean;
  display_order: number;
}

interface Customer {
  id: string;
  name: string;
  email: string;
  address: string;
  phone?: string;
  custom_fields?: Record<string, any>;
}

interface DynamicCustomerFormProps {
  customFields: CustomField[];
  formData: any;
  onChange: (data: any) => void;
  editingCustomer: Customer | null;
}

const DynamicCustomerForm = ({ customFields, formData, onChange, editingCustomer }: DynamicCustomerFormProps) => {
  const [customFieldValues, setCustomFieldValues] = useState<Record<string, any>>({});

  useEffect(() => {
    if (editingCustomer?.custom_fields) {
      setCustomFieldValues(editingCustomer.custom_fields);
    } else {
      // Initialize with default values from existing customers if any
      const defaultValues: Record<string, any> = {};
      customFields.forEach(field => {
        defaultValues[field.field_name] = "";
      });
      setCustomFieldValues(defaultValues);
    }
  }, [editingCustomer, customFields]);

  const handleCustomFieldChange = (fieldName: string, value: any) => {
    const updatedValues = { ...customFieldValues, [fieldName]: value };
    setCustomFieldValues(updatedValues);
    onChange({ ...formData, custom_fields: updatedValues });
  };

  const renderCustomField = (field: CustomField) => {
    const value = customFieldValues[field.field_name] || "";
    
    switch (field.field_type) {
      case 'textarea':
        return (
          <Textarea
            id={field.field_name}
            value={value}
            onChange={(e) => handleCustomFieldChange(field.field_name, e.target.value)}
            placeholder={`Enter ${field.field_label.toLowerCase()}`}
            required={field.is_required}
          />
        );
      case 'number':
        return (
          <Input
            id={field.field_name}
            type="number"
            value={value}
            onChange={(e) => handleCustomFieldChange(field.field_name, parseFloat(e.target.value) || "")}
            placeholder={`Enter ${field.field_label.toLowerCase()}`}
            required={field.is_required}
          />
        );
      case 'date':
        return (
          <Input
            id={field.field_name}
            type="date"
            value={value}
            onChange={(e) => handleCustomFieldChange(field.field_name, e.target.value)}
            required={field.is_required}
          />
        );
      case 'email':
        return (
          <Input
            id={field.field_name}
            type="email"
            value={value}
            onChange={(e) => handleCustomFieldChange(field.field_name, e.target.value)}
            placeholder={`Enter ${field.field_label.toLowerCase()}`}
            required={field.is_required}
          />
        );
      case 'phone':
        return (
          <Input
            id={field.field_name}
            type="tel"
            value={value}
            onChange={(e) => handleCustomFieldChange(field.field_name, e.target.value)}
            placeholder={`Enter ${field.field_label.toLowerCase()}`}
            required={field.is_required}
          />
        );
      default:
        return (
          <Input
            id={field.field_name}
            type="text"
            value={value}
            onChange={(e) => handleCustomFieldChange(field.field_name, e.target.value)}
            placeholder={`Enter ${field.field_label.toLowerCase()}`}
            required={field.is_required}
          />
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Standard fields */}
      <div>
        <Label htmlFor="name">Customer Name *</Label>
        <Input
          id="name"
          value={formData.name}
          onChange={(e) => onChange({ ...formData, name: e.target.value })}
          placeholder="Enter customer name"
          required
        />
      </div>
      <div>
        <Label htmlFor="email">Email Address *</Label>
        <Input
          id="email"
          type="email"
          value={formData.email}
          onChange={(e) => onChange({ ...formData, email: e.target.value })}
          placeholder="Enter email address"
          required
        />
      </div>
      <div>
        <Label htmlFor="phone">Phone Number</Label>
        <Input
          id="phone"
          value={formData.phone}
          onChange={(e) => onChange({ ...formData, phone: e.target.value })}
          placeholder="Enter phone number"
        />
      </div>
      <div>
        <Label htmlFor="address">Address</Label>
        <Textarea
          id="address"
          value={formData.address}
          onChange={(e) => onChange({ ...formData, address: e.target.value })}
          placeholder="Enter customer address"
          rows={3}
        />
      </div>

      {/* Custom fields */}
      {customFields.map((field) => (
        <div key={field.id}>
          <Label htmlFor={field.field_name}>
            {field.field_label} {field.is_required && '*'}
          </Label>
          {renderCustomField(field)}
        </div>
      ))}
    </div>
  );
};

export default DynamicCustomerForm;