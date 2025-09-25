import { useState } from "react";
import { Controller } from "react-hook-form";
import { Plus, X } from "lucide-react";

interface Property {
  label: string;
  values: string[];
}

interface Props {
  control: any;
  errors: any;
}

const CustomProperties = ({ control, errors }: Props) => {
  const [newLabel, setNewLabel] = useState("");
  const [newValues, setNewValues] = useState<{ [key: number]: string }>({});

  const addProperty = (field: any) => {
    if (!newLabel.trim()) return;

    const updated = [
      ...(field.value || []),
      { label: newLabel, values: [] } as Property,
    ];
    field.onChange(updated);
    setNewLabel("");
  };

  const removeProperty = (field: any, index: number) => {
    const updated = field.value.filter((_: any, i: number) => i !== index);
    field.onChange(updated);
  };

  const addValueToProperty = (field: any, propertyIndex: number) => {
    const valueToAdd = newValues[propertyIndex]?.trim();
    if (!valueToAdd) return;

    const updated = [...field.value];
    updated[propertyIndex] = {
      ...updated[propertyIndex],
      values: [...updated[propertyIndex].values, valueToAdd]
    };
    field.onChange(updated);
    
    setNewValues(prev => ({ ...prev, [propertyIndex]: "" }));
  };

  const removeValueFromProperty = (field: any, propertyIndex: number, valueIndex: number) => {
    const updated = [...field.value];
    updated[propertyIndex] = {
      ...updated[propertyIndex],
      values: updated[propertyIndex].values.filter((_: string, i: number) => i !== valueIndex)
    };
    field.onChange(updated);
  };

  const handleValueInputChange = (propertyIndex: number, value: string) => {
    setNewValues(prev => ({ ...prev, [propertyIndex]: value }));
  };

  const handleKeyPress = (e: React.KeyboardEvent, field: any, propertyIndex: number) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addValueToProperty(field, propertyIndex);
    }
  };

  return (
    <div>
      <label className="block text-white font-medium mb-2">Custom Properties</label>
      <Controller
        name="customProperties"
        control={control}
        render={({ field }) => (
          <div>
          {/* Existing Properties */}
          {field.value?.map((property: Property, propertyIndex: number) => (
            <div key={propertyIndex} className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <label className="text-white font-medium">{property.label}</label>
                <button
                  type="button"
                  onClick={() => removeProperty(field, propertyIndex)}
                  className="text-red-400 hover:text-red-300"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Property Values as Tags */}
              {property.values.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-2">
                  {property.values.map((value, valueIndex) => (
                    <span
                      key={valueIndex}
                      className="inline-flex items-center gap-1 px-2 py-1 bg-blue-600 text-white rounded text-sm"
                    >
                      {value}
                      <button
                        type="button"
                        onClick={() => removeValueFromProperty(field, propertyIndex, valueIndex)}
                        className="text-blue-200 hover:text-white"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {/* Add Value Input - Same styling as main form */}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder={`Add ${property.label.toLowerCase()} value`}
                  value={newValues[propertyIndex] || ""}
                  onChange={(e) => handleValueInputChange(propertyIndex, e.target.value)}
                  onKeyPress={(e) => handleKeyPress(e, field, propertyIndex)}
                  className="flex-1 px-3 py-2 bg-gray-900 border border-gray-700 rounded text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                />
                <button
                  type="button"
                  onClick={() => addValueToProperty(field, propertyIndex)}
                  className="px-3 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm"
                >
                  Add
                </button>
              </div>
            </div>
          ))}

          {/* Add New Property Input - Exactly like the form */}
          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Enter property label (e.g., Material, Warranty)"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addProperty(field);
                }
              }}
              className="flex-1 px-3 py-2 bg-gray-900 border border-gray-700 rounded text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
            />
            <button
              type="button"
              onClick={() => addProperty(field)}
              className="flex items-center gap-1 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 font-medium"
            >
              <Plus size={16} />
              Add
            </button>
          </div>

          {/* Error Handling */}
          {errors?.customProperties && (
            <p className="text-red-400 text-sm mt-2">
              {errors.customProperties.message as string}
            </p>
          )}
        </div>
      )}
    />
    </div>
  );
};

export default CustomProperties;