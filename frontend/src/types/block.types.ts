// Element types enum
export type ElementType =
  | "text"
  | "textarea"
  | "number"
  | "email"
  | "phone"
  | "date"
  | "select"
  | "multiselect"
  | "radio"
  | "checkbox"
  | "file"
  | "yesno"
  | "rating"
  | "heading"
  | "pagebreak";

// Block categories
export type BlockCategory = "basic" | "template" | "layout";

// Validation rule definition (JSON-serializable)
export interface ValidationRule {
  type: "required" | "min" | "max" | "pattern" | "email" | "url" | "custom";
  value?: string | number | boolean;
  message?: string;
}

// Option for select/radio/checkbox
export interface SelectOption {
  label: string;
  value: string;
}

// Single form element within a block
export interface FormElement {
  id: string;
  type: ElementType;
  name: string; // Field key for form data
  label: string;
  placeholder?: string;
  required: boolean;
  helperText?: string;
  validation?: ValidationRule[];
  options?: SelectOption[]; // For select/radio/checkbox
  defaultValue?: unknown;
  accept?: string; // For file upload (e.g., '.pdf,.doc')
  maxCount?: number; // For file upload
  min?: number; // For number/rating
  max?: number; // For number/rating
  rows?: number; // For textarea
}

// Block instance on the canvas
export interface BlockInstance {
  id: string; // Unique instance ID (nanoid)
  blockType: string; // References block-registry key
  label: string; // Editable block title
  elements: FormElement[]; // Form elements in this block
  isCollapsed?: boolean; // UI state
  stepTitle?: string; // Optional title for page break steps
}

// Block definition in registry (template)
export interface BlockDefinition {
  id: string; // Unique block type key
  label: string; // Display name
  description?: string;
  icon: string; // Icon name
  category: BlockCategory;
  defaultElements: Omit<FormElement, "id">[]; // Default elements when block is added
}
