-- Add custom fields support to customers table
ALTER TABLE public.customers 
ADD COLUMN custom_fields JSONB DEFAULT '{}';

-- Create a table to store custom field definitions
CREATE TABLE public.customer_field_definitions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  field_name TEXT NOT NULL,
  field_type TEXT NOT NULL DEFAULT 'text', -- text, number, email, phone, date
  field_label TEXT NOT NULL,
  is_required BOOLEAN NOT NULL DEFAULT false,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, field_name)
);

-- Enable RLS on customer_field_definitions
ALTER TABLE public.customer_field_definitions ENABLE ROW LEVEL SECURITY;

-- Create policies for customer_field_definitions
CREATE POLICY "Users can view their own customer field definitions" 
ON public.customer_field_definitions 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own customer field definitions" 
ON public.customer_field_definitions 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own customer field definitions" 
ON public.customer_field_definitions 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own customer field definitions" 
ON public.customer_field_definitions 
FOR DELETE 
USING (auth.uid() = user_id);

-- Add trigger for updated_at on customer_field_definitions
CREATE TRIGGER update_customer_field_definitions_updated_at
BEFORE UPDATE ON public.customer_field_definitions
FOR EACH ROW
EXECUTE FUNCTION public.update_inventory_updated_at_column();