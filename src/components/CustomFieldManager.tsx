import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Trash2, GripVertical } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

interface CustomField {
  id: string;
  field_name: string;
  field_type: string;
  field_label: string;
  is_required: boolean;
  display_order: number;
}

interface CustomFieldManagerProps {
  onFieldsChange: (fields: CustomField[]) => void;
}

const CustomFieldManager = ({ onFieldsChange }: CustomFieldManagerProps) => {
  const { user } = useAuth();
  const [fields, setFields] = useState<CustomField[]>([]);
  const [editingField, setEditingField] = useState<CustomField | null>(null);
  const [newField, setNewField] = useState({
    field_name: "",
    field_type: "text",
    field_label: "",
    is_required: false
  });

  useEffect(() => {
    if (user) {
      loadFields();
    }
  }, [user]);

  useEffect(() => {
    onFieldsChange(fields);
  }, [fields, onFieldsChange]);

  const loadFields = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('customer_field_definitions')
      .select('*')
      .eq('user_id', user.id)
      .order('display_order');

    if (error) {
      console.error('Error loading custom fields:', error);
    } else {
      setFields(data || []);
    }
  };

  const addField = async () => {
    if (!user || !newField.field_label) {
      toast({
        title: "Error",
        description: "Field label is required",
        variant: "destructive",
      });
      return;
    }

    const fieldName = newField.field_name || newField.field_label.toLowerCase().replace(/\s+/g, '_');

    const { error } = await supabase
      .from('customer_field_definitions')
      .insert({
        user_id: user.id,
        field_name: fieldName,
        field_type: newField.field_type,
        field_label: newField.field_label,
        is_required: newField.is_required,
        display_order: fields.length
      });

    if (error) {
      toast({
        title: "Error",
        description: "Failed to add custom field",
        variant: "destructive",
      });
    } else {
      setNewField({
        field_name: "",
        field_type: "text",
        field_label: "",
        is_required: false
      });
      loadFields();
      toast({
        title: "Success",
        description: "Custom field added successfully",
      });
    }
  };

  const removeField = async (fieldId: string) => {
    const { error } = await supabase
      .from('customer_field_definitions')
      .delete()
      .eq('id', fieldId);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to remove custom field",
        variant: "destructive",
      });
    } else {
      loadFields();
      toast({
        title: "Success",
        description: "Custom field removed successfully",
      });
    }
  };

  const editField = (field: CustomField) => {
    setEditingField(field);
    setNewField({
      field_name: field.field_name,
      field_type: field.field_type,
      field_label: field.field_label,
      is_required: field.is_required
    });
  };

  const updateField = async () => {
    if (!editingField || !newField.field_label) {
      toast({
        title: "Error",
        description: "Field label is required",
        variant: "destructive",
      });
      return;
    }

    const fieldName = newField.field_name || newField.field_label.toLowerCase().replace(/\s+/g, '_');

    const { error } = await supabase
      .from('customer_field_definitions')
      .update({
        field_name: fieldName,
        field_type: newField.field_type,
        field_label: newField.field_label,
        is_required: newField.is_required
      })
      .eq('id', editingField.id);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to update custom field",
        variant: "destructive",
      });
    } else {
      setEditingField(null);
      setNewField({
        field_name: "",
        field_type: "text",
        field_label: "",
        is_required: false
      });
      loadFields();
      toast({
        title: "Success",
        description: "Custom field updated successfully",
      });
    }
  };

  const cancelEdit = () => {
    setEditingField(null);
    setNewField({
      field_name: "",
      field_type: "text",
      field_label: "",
      is_required: false
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Custom Fields</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Existing fields */}
        {fields.map((field) => (
          <div key={field.id} className="flex items-center gap-3 p-3 border rounded-lg">
            <GripVertical className="w-4 h-4 text-gray-400" />
            <div className="flex-1">
              <div className="font-medium">{field.field_label}</div>
              <div className="text-sm text-gray-500">
                {field.field_type} • {field.is_required ? 'Required' : 'Optional'}
              </div>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => editField(field)}
              className="mr-2"
            >
              Edit
            </Button>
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

        {/* Add/Edit field */}
        <div className="border-t pt-4 space-y-3">
          <h4 className="font-medium">{editingField ? 'Edit Field' : 'Add New Field'}</h4>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="fieldLabel">Field Label</Label>
              <Input
                id="fieldLabel"
                placeholder="e.g., Age, Gender"
                value={newField.field_label}
                onChange={(e) => setNewField({ ...newField, field_label: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="fieldType">Field Type</Label>
              <Select
                value={newField.field_type}
                onValueChange={(value) => setNewField({ ...newField, field_type: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="text">Text</SelectItem>
                  <SelectItem value="number">Number</SelectItem>
                  <SelectItem value="email">Email</SelectItem>
                  <SelectItem value="phone">Phone</SelectItem>
                  <SelectItem value="date">Date</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label htmlFor="fieldName">Field Name (Internal)</Label>
            <Input
              id="fieldName"
              placeholder="e.g., age, gender (auto-generated from label)"
              value={newField.field_name || newField.field_label.toLowerCase().replace(/\s+/g, '_')}
              onChange={(e) => setNewField({ ...newField, field_name: e.target.value })}
            />
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="required"
              checked={newField.is_required}
              onChange={(e) => setNewField({ ...newField, is_required: e.target.checked })}
            />
            <Label htmlFor="required">Required field</Label>
          </div>
          <div className="flex gap-2">
            {editingField ? (
              <>
                <Button onClick={updateField} size="sm" variant="outline">
                  Update Field
                </Button>
                <Button onClick={cancelEdit} size="sm" variant="ghost">
                  Cancel
                </Button>
              </>
            ) : (
              <Button onClick={addField} size="sm" variant="outline">
                <Plus className="w-4 h-4 mr-2" />
                Add Field
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default CustomFieldManager;
