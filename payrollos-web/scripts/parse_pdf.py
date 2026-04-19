#!/usr/bin/env python3
"""
PayrollOS PDF Parser — Deterministic table extraction
Uses pdfplumber to detect and extract salary tables from PDFs.
No AI, no API calls — pure PDF structure analysis.
"""

import sys
import json
import os

try:
    import pdfplumber
except ImportError:
    print(json.dumps({"error": "pdfplumber not installed. Run: pip install pdfplumber"}))
    sys.exit(1)

def extract_tables_from_pdf(pdf_path):
    """Extract all tables from a PDF and return structured data."""
    all_rows = []
    all_headers = []
    
    try:
        with pdfplumber.open(pdf_path) as pdf:
            for page_num, page in enumerate(pdf.pages):
                # Method 1: Extract tables using pdfplumber's table detection
                tables = page.extract_tables()
                
                if tables:
                    for table in tables:
                        if not table or len(table) < 2:
                            continue
                        
                        # First row is usually headers
                        headers = [str(h).strip() if h else f"col_{i+1}" for i, h in enumerate(table[0])]
                        
                        # Rest are data rows
                        for row in table[1:]:
                            if not any(cell for cell in row if cell):
                                continue  # Skip empty rows
                            
                            data_row = {}
                            for i, cell in enumerate(row):
                                if i < len(headers):
                                    header = headers[i]
                                    value = str(cell).strip() if cell else ""
                                    
                                    # Try to convert to number
                                    if value:
                                        # Remove currency symbols, commas
                                        cleaned = value.replace(',', '').replace('Rs', '').replace('PKR', '').replace('₨', '').replace('$', '').strip()
                                        try:
                                            data_row[header] = float(cleaned) if '.' in cleaned else int(cleaned)
                                        except (ValueError, TypeError):
                                            data_row[header] = value
                                    else:
                                        data_row[header] = ""
                            
                            if data_row:
                                all_rows.append(data_row)
                                if not all_headers:
                                    all_headers = list(data_row.keys())
                
                # Method 2: If no tables detected, try text extraction with smart parsing
                if not tables:
                    text = page.extract_text()
                    if text:
                        # Try to detect columnar data by analyzing text layout
                        words = page.extract_words()
                        if words:
                            # Group words by y-coordinate to detect rows
                            rows_by_y = {}
                            for word in words:
                                y = round(word['top'], 1)  # Round to 1 decimal for grouping
                                if y not in rows_by_y:
                                    rows_by_y[y] = []
                                rows_by_y[y].append({
                                    'text': word['text'],
                                    'x0': word['x0'],
                                    'x1': word['x1']
                                })
                            
                            # Sort rows by y-coordinate
                            sorted_ys = sorted(rows_by_y.keys())
                            
                            if len(sorted_ys) > 1:
                                # Detect columns by x-coordinates
                                all_x_positions = []
                                for y in sorted_ys:
                                    for word in rows_by_y[y]:
                                        all_x_positions.append(word['x0'])
                                
                                if all_x_positions:
                                    # Cluster x-positions to find column boundaries
                                    all_x_positions.sort()
                                    columns = []
                                    if all_x_positions:
                                        current_col_start = all_x_positions[0]
                                        for x in all_x_positions[1:]:
                                            if x - current_col_start > 30:  # New column if gap > 30px
                                                columns.append(current_col_start)
                                                current_col_start = x
                                        columns.append(current_col_start)
                                    
                                    # Build table from word positions
                                    for y in sorted_ys:
                                        words_in_row = sorted(rows_by_y[y], key=lambda w: w['x0'])
                                        row_data = {}
                                        for word in words_in_row:
                                            # Find which column this word belongs to
                                            col_idx = 0
                                            for i, col_x in enumerate(columns):
                                                if abs(word['x0'] - col_x) < 50:
                                                    col_idx = i
                                                    break
                                            header = f"col_{col_idx + 1}"
                                            row_data[header] = word['text']
                                        
                                        if row_data:
                                            all_rows.append(row_data)
                                            if not all_headers:
                                                all_headers = list(row_data.keys())
    
    except Exception as e:
        return {"error": f"PDF parsing failed: {str(e)}", "employees": []}
    
    if not all_rows:
        return {"error": "No tabular data found in PDF", "employees": []}
    
    # Clean up data: remove rows that are clearly headers/footers
    cleaned_rows = []
    for row in all_rows:
        # Skip rows where all values are the same (likely headers repeated)
        values = [v for v in row.values() if v != "" and v is not None]
        if len(values) > 1 and len(set(str(v) for v in values)) == 1:
            continue
        cleaned_rows.append(row)
    
    return {
        "employees": cleaned_rows,
        "totalRowsFound": len(cleaned_rows),
        "headers": all_headers if all_headers else (list(cleaned_rows[0].keys()) if cleaned_rows else []),
        "method": "pdfplumber",
        "confidence": 0.85 if tables else 0.6  # Lower confidence if fallback method used
    }

def main():
    if len(sys.argv) < 2:
        print(json.dumps({"error": "No PDF file provided"}))
        sys.exit(1)
    
    pdf_path = sys.argv[1]
    
    if not os.path.exists(pdf_path):
        print(json.dumps({"error": f"File not found: {pdf_path}"}))
        sys.exit(1)
    
    result = extract_tables_from_pdf(pdf_path)
    print(json.dumps(result, ensure_ascii=False, indent=2))

if __name__ == "__main__":
    main()
