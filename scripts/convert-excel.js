const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

const excelPath = 'C:/Users/Justin/Downloads/ISProject/HR Data.xlsx';
const outputPath = path.resolve(__dirname, '../public/hr-data.json');

try {
  const workbook = XLSX.readFile(excelPath);
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(sheet);
  
  console.log('Sheet names:', workbook.SheetNames);
  console.log('Total rows:', data.length);
  console.log('Sample data:', JSON.stringify(data.slice(0, 2), null, 2));
  
  fs.writeFileSync(outputPath, JSON.stringify(data, null, 2));
  console.log('Data saved to:', outputPath);
} catch (error) {
  console.error('Error:', error.message);
}
