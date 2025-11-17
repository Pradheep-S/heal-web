import csv from 'csv-writer';
import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { logger } from '../utils/logger.js';
import { AppError } from '../middleware/errorHandler.js';

/**
 * Export data to CSV format
 */
export const exportToCSV = async (data, reportType) => {
  try {
    const timestamp = Date.now();
    const filename = `${reportType}_report_${timestamp}.csv`;
    const filepath = path.join('exports', filename);

    // Ensure exports directory exists
    if (!fs.existsSync('exports')) {
      fs.mkdirSync('exports', { recursive: true });
    }

    let records = [];
    let headers = [];

    switch (reportType) {
      case 'monthly':
        headers = [
          { id: 'period', title: 'Period' },
          { id: 'totalFacilities', title: 'Total Facilities' },
          { id: 'totalOPDPatients', title: 'Total OPD Patients' },
          { id: 'totalIPDAdmissions', title: 'Total IPD Admissions' },
          { id: 'totalDeliveries', title: 'Total Deliveries' },
          { id: 'totalVaccinations', title: 'Total Vaccinations' },
          { id: 'averageBedOccupancy', title: 'Average Bed Occupancy (%)' },
          { id: 'averagePatientSatisfaction', title: 'Average Patient Satisfaction' }
        ];
        records = data.summary ? [data.summary] : [];
        break;

      case 'kpi':
        headers = [
          { id: 'kpi', title: 'KPI' },
          { id: 'value', title: 'Value' },
          { id: 'target', title: 'Target' },
          { id: 'achievement', title: 'Achievement (%)' }
        ];
        
        if (data.kpis && data.targets && data.achievements) {
          records = [
            { kpi: 'Bed Occupancy Rate', value: data.kpis.averageBedOccupancyRate, target: data.targets.bedOccupancyRate, achievement: data.achievements.bedOccupancyAchievement },
            { kpi: 'Patient Satisfaction', value: data.kpis.averagePatientSatisfaction, target: data.targets.patientSatisfaction, achievement: data.achievements.patientSatisfactionAchievement },
            { kpi: 'Infection Rate', value: data.kpis.averageInfectionRate, target: data.targets.infectionRate, achievement: data.achievements.infectionControlAchievement },
            { kpi: 'Institutional Delivery Rate', value: data.kpis.institutionalDeliveryRate, target: data.targets.institutionalDeliveryRate, achievement: data.achievements.deliveryAchievement },
            { kpi: 'Budget Utilization', value: data.kpis.budgetUtilization, target: data.targets.budgetUtilization, achievement: data.achievements.budgetAchievement }
          ];
        }
        break;

      case 'comparative':
        headers = [
          { id: 'location', title: 'Location' },
          { id: 'totalFacilities', title: 'Total Facilities' },
          { id: 'totalOPDPatients', title: 'Total OPD Patients' },
          { id: 'totalIPDAdmissions', title: 'Total IPD Admissions' },
          { id: 'averageBedOccupancy', title: 'Average Bed Occupancy (%)' },
          { id: 'averagePerformanceScore', title: 'Average Performance Score' },
          { id: 'rank', title: 'Rank' }
        ];
        
        records = data.comparative ? data.comparative.map((item, index) => ({
          location: `${item._id.district}, ${item._id.state}`,
          totalFacilities: item.totalFacilities,
          totalOPDPatients: item.totalOPDPatients,
          totalIPDAdmissions: item.totalIPDAdmissions,
          averageBedOccupancy: item.averageBedOccupancy,
          averagePerformanceScore: item.averagePerformanceScore,
          rank: index + 1
        })) : [];
        break;

      default:
        throw new AppError('Unsupported report type for CSV export', 400, 'UNSUPPORTED_CSV_EXPORT');
    }

    // Create CSV writer
    const csvWriter = csv.createObjectCsvWriter({
      path: filepath,
      header: headers
    });

    // Write records to CSV
    await csvWriter.writeRecords(records);

    // Read the file and return as string
    const csvContent = fs.readFileSync(filepath, 'utf8');
    
    // Clean up the temporary file
    fs.unlinkSync(filepath);

    logger.info(`CSV export completed for ${reportType} report`);
    return csvContent;

  } catch (error) {
    logger.error('CSV export error:', error);
    throw new AppError('Failed to export CSV', 500, 'CSV_EXPORT_ERROR');
  }
};

/**
 * Export data to PDF format
 */
export const exportToPDF = async (data, reportType) => {
  try {
    const doc = new PDFDocument();
    const chunks = [];

    // Collect PDF data
    doc.on('data', chunk => chunks.push(chunk));

    // Add header
    doc.fontSize(20).text('HEAL - Health Entry And Analytics Link', 50, 50);
    doc.fontSize(16).text(`${reportType.toUpperCase()} REPORT`, 50, 80);
    doc.fontSize(12).text(`Generated on: ${new Date().toLocaleDateString()}`, 50, 110);
    
    let yPosition = 150;

    switch (reportType) {
      case 'monthly':
        if (data.summary) {
          doc.text('Monthly Performance Summary', 50, yPosition);
          yPosition += 30;
          
          doc.text(`Period: ${data.summary.period || 'N/A'}`, 50, yPosition);
          yPosition += 20;
          doc.text(`Total Facilities: ${data.summary.totalFacilities || 0}`, 50, yPosition);
          yPosition += 20;
          doc.text(`Total OPD Patients: ${data.summary.totalOPDPatients || 0}`, 50, yPosition);
          yPosition += 20;
          doc.text(`Total IPD Admissions: ${data.summary.totalIPDAdmissions || 0}`, 50, yPosition);
          yPosition += 20;
          doc.text(`Total Deliveries: ${data.summary.totalDeliveries || 0}`, 50, yPosition);
          yPosition += 20;
          doc.text(`Total Vaccinations: ${data.summary.totalVaccinations || 0}`, 50, yPosition);
          yPosition += 20;
          doc.text(`Average Bed Occupancy: ${(data.summary.averageBedOccupancy || 0).toFixed(1)}%`, 50, yPosition);
          yPosition += 20;
          doc.text(`Average Patient Satisfaction: ${(data.summary.averagePatientSatisfaction || 0).toFixed(1)}`, 50, yPosition);
        }
        break;

      case 'kpi':
        if (data.kpis) {
          doc.text('Key Performance Indicators', 50, yPosition);
          yPosition += 30;
          
          doc.text(`Overall Health Index: ${(data.kpis.overallHealthIndex || 0).toFixed(1)}`, 50, yPosition);
          yPosition += 20;
          doc.text(`Performance Grade: ${data.overallPerformance?.grade || 'N/A'}`, 50, yPosition);
          yPosition += 30;
          
          doc.text('KPI Details:', 50, yPosition);
          yPosition += 20;
          doc.text(`• Bed Occupancy Rate: ${(data.kpis.averageBedOccupancyRate || 0).toFixed(1)}%`, 70, yPosition);
          yPosition += 15;
          doc.text(`• Patient Satisfaction: ${(data.kpis.averagePatientSatisfaction || 0).toFixed(1)}`, 70, yPosition);
          yPosition += 15;
          doc.text(`• Infection Rate: ${(data.kpis.averageInfectionRate || 0).toFixed(1)}%`, 70, yPosition);
          yPosition += 15;
          doc.text(`• Institutional Delivery Rate: ${(data.kpis.institutionalDeliveryRate || 0).toFixed(1)}%`, 70, yPosition);
          yPosition += 15;
          doc.text(`• Budget Utilization: ${(data.kpis.budgetUtilization || 0).toFixed(1)}%`, 70, yPosition);
        }
        break;

      case 'comparative':
        if (data.comparative && data.comparative.length > 0) {
          doc.text('Comparative Performance Analysis', 50, yPosition);
          yPosition += 30;
          
          data.comparative.forEach((item, index) => {
            if (yPosition > 700) { // Start new page if needed
              doc.addPage();
              yPosition = 50;
            }
            
            doc.text(`${index + 1}. ${item._id.district}, ${item._id.state}`, 50, yPosition);
            yPosition += 15;
            doc.text(`   Facilities: ${item.totalFacilities} | Patients: ${item.totalPopulationServed} | Score: ${(item.averagePerformanceScore || 0).toFixed(1)}`, 70, yPosition);
            yPosition += 25;
          });
        }
        break;

      default:
        doc.text('Report data not available for PDF export', 50, yPosition);
    }

    // Finalize PDF
    doc.end();

    // Wait for PDF generation to complete
    return new Promise((resolve, reject) => {
      doc.on('end', () => {
        const pdfBuffer = Buffer.concat(chunks);
        logger.info(`PDF export completed for ${reportType} report`);
        resolve(pdfBuffer);
      });

      doc.on('error', (error) => {
        logger.error('PDF generation error:', error);
        reject(new AppError('Failed to generate PDF', 500, 'PDF_GENERATION_ERROR'));
      });
    });

  } catch (error) {
    logger.error('PDF export error:', error);
    throw new AppError('Failed to export PDF', 500, 'PDF_EXPORT_ERROR');
  }
};

/**
 * Export facility data to CSV
 */
export const exportFacilitiesCSV = async (facilities) => {
  try {
    const headers = [
      { id: 'name', title: 'Facility Name' },
      { id: 'code', title: 'Facility Code' },
      { id: 'type', title: 'Type' },
      { id: 'category', title: 'Category' },
      { id: 'district', title: 'District' },
      { id: 'state', title: 'State' },
      { id: 'totalBeds', title: 'Total Beds' },
      { id: 'doctors', title: 'Doctors' },
      { id: 'nurses', title: 'Nurses' },
      { id: 'isActive', title: 'Active' }
    ];

    const records = facilities.map(facility => ({
      name: facility.name,
      code: facility.code,
      type: facility.type,
      category: facility.category,
      district: facility.address?.district || '',
      state: facility.address?.state || '',
      totalBeds: facility.capacity?.totalBeds || 0,
      doctors: facility.staff?.doctors || 0,
      nurses: facility.staff?.nurses || 0,
      isActive: facility.isActive ? 'Yes' : 'No'
    }));

    // Create temporary file
    const timestamp = Date.now();
    const filename = `facilities_export_${timestamp}.csv`;
    const filepath = path.join('exports', filename);

    if (!fs.existsSync('exports')) {
      fs.mkdirSync('exports', { recursive: true });
    }

    const csvWriter = csv.createObjectCsvWriter({
      path: filepath,
      header: headers
    });

    await csvWriter.writeRecords(records);

    const csvContent = fs.readFileSync(filepath, 'utf8');
    fs.unlinkSync(filepath);

    return csvContent;

  } catch (error) {
    logger.error('Facilities CSV export error:', error);
    throw new AppError('Failed to export facilities CSV', 500, 'FACILITIES_CSV_EXPORT_ERROR');
  }
};

/**
 * Export users data to CSV
 */
export const exportUsersCSV = async (users) => {
  try {
    const headers = [
      { id: 'name', title: 'Name' },
      { id: 'email', title: 'Email' },
      { id: 'role', title: 'Role' },
      { id: 'district', title: 'District' },
      { id: 'state', title: 'State' },
      { id: 'facilityName', title: 'Facility' },
      { id: 'isActive', title: 'Active' },
      { id: 'lastLogin', title: 'Last Login' },
      { id: 'createdAt', title: 'Created At' }
    ];

    const records = users.map(user => ({
      name: user.name,
      email: user.email,
      role: user.role,
      district: user.district || '',
      state: user.state || '',
      facilityName: user.facilityId?.name || '',
      isActive: user.isActive ? 'Yes' : 'No',
      lastLogin: user.lastLogin ? new Date(user.lastLogin).toLocaleDateString() : 'Never',
      createdAt: new Date(user.createdAt).toLocaleDateString()
    }));

    const timestamp = Date.now();
    const filename = `users_export_${timestamp}.csv`;
    const filepath = path.join('exports', filename);

    if (!fs.existsSync('exports')) {
      fs.mkdirSync('exports', { recursive: true });
    }

    const csvWriter = csv.createObjectCsvWriter({
      path: filepath,
      header: headers
    });

    await csvWriter.writeRecords(records);

    const csvContent = fs.readFileSync(filepath, 'utf8');
    fs.unlinkSync(filepath);

    return csvContent;

  } catch (error) {
    logger.error('Users CSV export error:', error);
    throw new AppError('Failed to export users CSV', 500, 'USERS_CSV_EXPORT_ERROR');
  }
};

export default {
  exportToCSV,
  exportToPDF,
  exportFacilitiesCSV,
  exportUsersCSV
};