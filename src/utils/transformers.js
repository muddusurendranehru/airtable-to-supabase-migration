/**
 * Transform Airtable data to Supabase format
 * @param {Object} airtableData - Data from Airtable
 * @returns {Object} Transformed data ready for Supabase
 */
async function transformData(airtableData) {
  const transformedData = {};

  for (const [tableName, records] of Object.entries(airtableData)) {
    console.log(`🔄 Transforming ${records.length} records for table: ${tableName}`);
    
    transformedData[tableName] = records.map(record => {
      return transformRecord(record, tableName);
    });
  }

  return transformedData;
}

/**
 * Transform a single Airtable record to Supabase format
 * @param {Object} record - Airtable record
 * @param {string} tableName - Name of the table
 * @returns {Object} Transformed record
 */
function transformRecord(record, tableName) {
  const transformed = {
    id: record.id,
    created_at: record.createdTime,
    updated_at: new Date().toISOString()
  };

  // Transform fields
  for (const [fieldName, fieldValue] of Object.entries(record.fields)) {
    const transformedFieldName = transformFieldName(fieldName);
    const transformedFieldValue = transformFieldValue(fieldValue, fieldName);
    
    if (transformedFieldValue !== undefined) {
      transformed[transformedFieldName] = transformedFieldValue;
    }
  }

  return transformed;
}

/**
 * Transform Airtable field names to Supabase column names
 * @param {string} fieldName - Airtable field name
 * @returns {string} Supabase column name
 */
function transformFieldName(fieldName) {
  // Convert to snake_case
  return fieldName
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
}

/**
 * Transform Airtable field values to Supabase format
 * @param {*} fieldValue - Airtable field value
 * @param {string} fieldName - Original field name for context
 * @returns {*} Transformed field value
 */
function transformFieldValue(fieldValue, fieldName) {
  if (fieldValue === null || fieldValue === undefined) {
    return null;
  }

  // Handle arrays (multiple select, multiple record links)
  if (Array.isArray(fieldValue)) {
    if (fieldValue.length === 0) {
      return null;
    }
    
    // If it's an array of strings (multiple select), join them
    if (typeof fieldValue[0] === 'string') {
      return fieldValue.join(', ');
    }
    
    // If it's an array of objects (record links), extract IDs
    if (typeof fieldValue[0] === 'object' && fieldValue[0].id) {
      return fieldValue.map(item => item.id);
    }
    
    return fieldValue;
  }

  // Handle objects (single record link)
  if (typeof fieldValue === 'object' && fieldValue.id) {
    return fieldValue.id;
  }

  // Handle dates
  if (fieldValue instanceof Date) {
    return fieldValue.toISOString();
  }

  // Handle strings that look like dates
  if (typeof fieldValue === 'string' && isDateString(fieldValue)) {
    return new Date(fieldValue).toISOString();
  }

  // Handle boolean values
  if (typeof fieldValue === 'boolean') {
    return fieldValue;
  }

  // Handle numbers
  if (typeof fieldValue === 'number') {
    return fieldValue;
  }

  // Default: return as string
  return String(fieldValue);
}

/**
 * Check if a string looks like a date
 * @param {string} str - String to check
 * @returns {boolean} True if it looks like a date
 */
function isDateString(str) {
  const dateRegex = /^\d{4}-\d{2}-\d{2}/;
  return dateRegex.test(str);
}

/**
 * Create Supabase table schema based on Airtable data
 * @param {Object} airtableData - Sample Airtable data
 * @returns {Object} Supabase table schemas
 */
function generateTableSchemas(airtableData) {
  const schemas = {};

  for (const [tableName, records] of Object.entries(airtableData)) {
    if (records.length === 0) continue;

    const sampleRecord = records[0];
    const columns = {
      id: { type: 'text', primary_key: true },
      created_at: { type: 'timestamp with time zone' },
      updated_at: { type: 'timestamp with time zone' }
    };

    // Analyze fields from the sample record
    for (const [fieldName, fieldValue] of Object.entries(sampleRecord.fields)) {
      const columnName = transformFieldName(fieldName);
      const columnType = inferColumnType(fieldValue);
      
      columns[columnName] = { type: columnType };
    }

    schemas[tableName] = columns;
  }

  return schemas;
}

/**
 * Infer Supabase column type from Airtable field value
 * @param {*} fieldValue - Airtable field value
 * @returns {string} Supabase column type
 */
function inferColumnType(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) {
    return 'text';
  }

  if (Array.isArray(fieldValue)) {
    if (fieldValue.length === 0) {
      return 'text';
    }
    
    if (typeof fieldValue[0] === 'string') {
      return 'text';
    }
    
    if (typeof fieldValue[0] === 'number') {
      return 'numeric[]';
    }
    
    return 'jsonb';
  }

  if (typeof fieldValue === 'object' && fieldValue.id) {
    return 'text';
  }

  if (fieldValue instanceof Date || (typeof fieldValue === 'string' && isDateString(fieldValue))) {
    return 'timestamp with time zone';
  }

  if (typeof fieldValue === 'boolean') {
    return 'boolean';
  }

  if (typeof fieldValue === 'number') {
    return Number.isInteger(fieldValue) ? 'integer' : 'numeric';
  }

  return 'text';
}

module.exports = {
  transformData,
  transformRecord,
  transformFieldName,
  transformFieldValue,
  generateTableSchemas
};
