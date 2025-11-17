import PerformanceEntry from '../models/PerformanceEntry.js';
import Facility from '../models/Facility.js';
import AuditLog from '../models/AuditLog.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { validatePerformanceEntry, validateListQuery } from '../utils/validators.js';
import { logger } from '../utils/logger.js';

/**
 * @desc    Generate comprehensive reports
 * @route   GET /api/reports
 * @access  Private
 */
export const getReports = asyncHandler(async (req, res) => {
  const { 
    year = new Date().getFullYear(), 
    month,
    quarter,
    reportType = 'monthly',
    state,
    district,
    subDistrict,
    facilityType,
    format = 'json'
  } = req.query;

  // Build location filter based on user role and query params
  let locationFilter = {};
  if (!['superadmin', 'admin'].includes(req.user.role)) {
    if (req.user.state) locationFilter.state = req.user.state;
    if (req.user.district) locationFilter.district = req.user.district;
    if (req.user.subDistrict) locationFilter.subDistrict = req.user.subDistrict;
  }

  // Override with query params if provided and user has access
  if (state && req.user.canAccessLocation(null, state)) locationFilter.state = state;
  if (district && req.user.canAccessLocation(district, state)) locationFilter.district = district;
  if (subDistrict && req.user.canAccessLocation(district, state, subDistrict)) locationFilter.subDistrict = subDistrict;

  // Build time filter
  let timeFilter = { 'reportingPeriod.year': parseInt(year) };
  if (month) timeFilter['reportingPeriod.month'] = parseInt(month);
  if (quarter) timeFilter['reportingPeriod.quarter'] = parseInt(quarter);

  // Build facility filter
  let facilityFilter = { isActive: true };
  if (locationFilter.state) facilityFilter['address.state'] = locationFilter.state;
  if (locationFilter.district) facilityFilter['address.district'] = locationFilter.district;
  if (locationFilter.subDistrict) facilityFilter['address.subDistrict'] = locationFilter.subDistrict;
  if (facilityType) facilityFilter.type = facilityType;

  try {
    let reportData;

    switch (reportType) {
      case 'monthly':
        reportData = await generateMonthlyReport(timeFilter, facilityFilter);
        break;
      case 'quarterly':
        reportData = await generateQuarterlyReport(timeFilter, facilityFilter);
        break;
      case 'annual':
        reportData = await generateAnnualReport(timeFilter, facilityFilter);
        break;
      case 'comparative':
        reportData = await generateComparativeReport(timeFilter, facilityFilter);
        break;
      case 'kpi':
        reportData = await generateKPIReport(timeFilter, facilityFilter);
        break;
      default:
        throw new AppError('Invalid report type', 400, 'INVALID_REPORT_TYPE');
    }

    // Log report generation
    await AuditLog.logAction({
      action: 'EXPORT',
      resource: { type: 'Report', name: `${reportType}_report_${year}` },
      user: {
        id: req.user._id,
        email: req.user.email,
        role: req.user.role,
        name: req.user.name
      },
      session: {
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      },
      metadata: {
        reportType,
        period: { year, month, quarter },
        location: locationFilter,
        format,
        severity: 'LOW'
      }
    });

    res.json({
      success: true,
      data: {
        reportType,
        period: { year: parseInt(year), month: month ? parseInt(month) : null, quarter: quarter ? parseInt(quarter) : null },
        location: locationFilter,
        ...reportData
      }
    });

  } catch (error) {
    logger.error('Report generation error:', error);
    throw new AppError('Failed to generate report', 500, 'REPORT_GENERATION_ERROR');
  }
});

/**
 * Generate monthly performance report
 */
const generateMonthlyReport = async (timeFilter, facilityFilter) => {
  const pipeline = [
    {
      $lookup: {
        from: 'facilities',
        localField: 'facilityId',
        foreignField: '_id',
        as: 'facility'
      }
    },
    { $unwind: '$facility' },
    { $match: { ...timeFilter, status: 'approved', facility: facilityFilter } },
    {
      $group: {
        _id: {
          month: '$reportingPeriod.month',
          year: '$reportingPeriod.year'
        },
        totalFacilities: { $sum: 1 },
        totalOPDPatients: { $sum: '$opd.totalPatients' },
        totalIPDAdmissions: { $sum: '$ipd.totalAdmissions' },
        totalDeliveries: { $sum: '$maternalHealth.institutionalDeliveries' },
        totalVaccinations: { $sum: '$immunization.totalVaccinations' },
        averageBedOccupancy: { $avg: '$ipd.bedOccupancyRate' },
        averagePatientSatisfaction: { $avg: '$quality.patientSatisfactionScore' },
        totalRevenue: { $sum: '$financial.revenue' },
        facilityTypes: { $push: '$facility.type' },
        locations: { $push: { district: '$facility.address.district', state: '$facility.address.state' } }
      }
    },
    {
      $addFields: {
        totalPatients: { $add: ['$totalOPDPatients', '$totalIPDAdmissions'] },
        period: { $concat: [{ $toString: '$_id.month' }, '/', { $toString: '$_id.year' }] }
      }
    }
  ];

  const [aggregateData] = await PerformanceEntry.aggregate(pipeline);
  
  // Get trending data (last 6 months for comparison)
  const trendPipeline = [...pipeline];
  trendPipeline[2].$match = {
    'reportingPeriod.year': timeFilter['reportingPeriod.year'],
    'reportingPeriod.month': { $gte: Math.max(1, (timeFilter['reportingPeriod.month'] || 12) - 5) },
    status: 'approved',
    facility: facilityFilter
  };

  const trendData = await PerformanceEntry.aggregate(trendPipeline);

  return {
    summary: aggregateData || {},
    trends: trendData
  };
};

/**
 * Generate quarterly performance report
 */
const generateQuarterlyReport = async (timeFilter, facilityFilter) => {
  const pipeline = [
    {
      $lookup: {
        from: 'facilities',
        localField: 'facilityId',
        foreignField: '_id',
        as: 'facility'
      }
    },
    { $unwind: '$facility' },
    { $match: { ...timeFilter, status: 'approved', facility: facilityFilter } },
    {
      $group: {
        _id: {
          quarter: '$reportingPeriod.quarter',
          year: '$reportingPeriod.year'
        },
        totalFacilities: { $sum: 1 },
        totalOPDPatients: { $sum: '$opd.totalPatients' },
        totalIPDAdmissions: { $sum: '$ipd.totalAdmissions' },
        totalDeliveries: { $sum: '$maternalHealth.institutionalDeliveries' },
        totalVaccinations: { $sum: '$immunization.totalVaccinations' },
        averageBedOccupancy: { $avg: '$ipd.bedOccupancyRate' },
        performanceScore: { $avg: '$performanceScore' },
        monthlyBreakdown: {
          $push: {
            month: '$reportingPeriod.month',
            opdPatients: '$opd.totalPatients',
            ipdAdmissions: '$ipd.totalAdmissions',
            facilityName: '$facility.name'
          }
        }
      }
    }
  ];

  const data = await PerformanceEntry.aggregate(pipeline);
  
  return {
    quarterlyData: data
  };
};

/**
 * Generate annual performance report
 */
const generateAnnualReport = async (timeFilter, facilityFilter) => {
  const pipeline = [
    {
      $lookup: {
        from: 'facilities',
        localField: 'facilityId',
        foreignField: '_id',
        as: 'facility'
      }
    },
    { $unwind: '$facility' },
    { $match: { ...timeFilter, status: 'approved', facility: facilityFilter } },
    {
      $group: {
        _id: '$reportingPeriod.year',
        totalFacilities: { $addToSet: '$facilityId' },
        totalOPDPatients: { $sum: '$opd.totalPatients' },
        totalIPDAdmissions: { $sum: '$ipd.totalAdmissions' },
        totalDeliveries: { $sum: '$maternalHealth.institutionalDeliveries' },
        totalVaccinations: { $sum: '$immunization.totalVaccinations' },
        quarterlyData: {
          $push: {
            quarter: '$reportingPeriod.quarter',
            month: '$reportingPeriod.month',
            opdPatients: '$opd.totalPatients',
            ipdAdmissions: '$ipd.totalAdmissions',
            deliveries: '$maternalHealth.institutionalDeliveries',
            vaccinations: '$immunization.totalVaccinations'
          }
        }
      }
    },
    {
      $addFields: {
        totalFacilityCount: { $size: '$totalFacilities' },
        totalPatients: { $add: ['$totalOPDPatients', '$totalIPDAdmissions'] }
      }
    }
  ];

  const [annualData] = await PerformanceEntry.aggregate(pipeline);

  return {
    annualSummary: annualData || {},
    yearOverYearComparison: await getYearOverYearComparison(timeFilter['reportingPeriod.year'], facilityFilter)
  };
};

/**
 * Generate comparative report
 */
const generateComparativeReport = async (timeFilter, facilityFilter) => {
  // Compare districts within a state or states within country
  const comparisonPipeline = [
    {
      $lookup: {
        from: 'facilities',
        localField: 'facilityId',
        foreignField: '_id',
        as: 'facility'
      }
    },
    { $unwind: '$facility' },
    { $match: { ...timeFilter, status: 'approved', facility: facilityFilter } },
    {
      $group: {
        _id: {
          district: '$facility.address.district',
          state: '$facility.address.state'
        },
        totalFacilities: { $sum: 1 },
        totalOPDPatients: { $sum: '$opd.totalPatients' },
        totalIPDAdmissions: { $sum: '$ipd.totalAdmissions' },
        averageBedOccupancy: { $avg: '$ipd.bedOccupancyRate' },
        averagePerformanceScore: { $avg: '$performanceScore' },
        totalPopulationServed: { $sum: { $add: ['$opd.totalPatients', '$ipd.totalAdmissions'] } }
      }
    },
    { $sort: { totalPopulationServed: -1 } }
  ];

  const comparativeData = await PerformanceEntry.aggregate(comparisonPipeline);

  return {
    comparative: comparativeData,
    rankings: comparativeData.map((item, index) => ({
      rank: index + 1,
      location: item._id,
      score: item.averagePerformanceScore || 0,
      populationServed: item.totalPopulationServed
    }))
  };
};

/**
 * Generate KPI report
 */
const generateKPIReport = async (timeFilter, facilityFilter) => {
  const kpiPipeline = [
    {
      $lookup: {
        from: 'facilities',
        localField: 'facilityId',
        foreignField: '_id',
        as: 'facility'
      }
    },
    { $unwind: '$facility' },
    { $match: { ...timeFilter, status: 'approved', facility: facilityFilter } },
    {
      $group: {
        _id: null,
        // Healthcare utilization KPIs
        totalOPDUtilization: { $sum: '$opd.totalPatients' },
        totalIPDUtilization: { $sum: '$ipd.totalAdmissions' },
        averageBedOccupancyRate: { $avg: '$ipd.bedOccupancyRate' },
        
        // Quality KPIs
        averagePatientSatisfaction: { $avg: '$quality.patientSatisfactionScore' },
        averageInfectionRate: { $avg: '$quality.infectionRate' },
        averageMortalityRate: { $avg: '$quality.mortalityRate' },
        
        // Maternal & Child Health KPIs
        institutionalDeliveryRate: { $avg: { $multiply: [{ $divide: ['$maternalHealth.institutionalDeliveries', { $add: ['$maternalHealth.institutionalDeliveries', '$maternalHealth.homeDeliveries'] }] }, 100] } },
        infantMortalityRate: { $avg: { $divide: ['$childHealth.infantDeaths', '$maternalHealth.institutionalDeliveries'] } },
        immunizationCoverage: { $avg: '$immunization.totalVaccinations' },
        
        // Financial KPIs
        averageRevenue: { $avg: '$financial.revenue' },
        averageExpenditure: { $avg: '$financial.expenditure' },
        budgetUtilization: { $avg: { $multiply: [{ $divide: ['$financial.govtUtilized', '$financial.govtAllocated'] }, 100] } },
        
        // Facility count
        reportingFacilities: { $sum: 1 }
      }
    },
    {
      $addFields: {
        profitMargin: { $subtract: ['$averageRevenue', '$averageExpenditure'] },
        overallHealthIndex: {
          $avg: [
            '$averagePatientSatisfaction',
            { $subtract: [100, '$averageInfectionRate'] },
            { $subtract: [100, '$averageMortalityRate'] },
            '$institutionalDeliveryRate'
          ]
        }
      }
    }
  ];

  const [kpiData] = await PerformanceEntry.aggregate(kpiPipeline);

  // Calculate KPI targets and achievements
  const targets = {
    bedOccupancyRate: 80,
    patientSatisfaction: 85,
    infectionRate: 5,
    institutionalDeliveryRate: 90,
    budgetUtilization: 95
  };

  const achievements = kpiData ? {
    bedOccupancyAchievement: (kpiData.averageBedOccupancyRate / targets.bedOccupancyRate) * 100,
    patientSatisfactionAchievement: (kpiData.averagePatientSatisfaction / targets.patientSatisfaction) * 100,
    infectionControlAchievement: ((targets.infectionRate - kpiData.averageInfectionRate) / targets.infectionRate) * 100,
    deliveryAchievement: (kpiData.institutionalDeliveryRate / targets.institutionalDeliveryRate) * 100,
    budgetAchievement: (kpiData.budgetUtilization / targets.budgetUtilization) * 100
  } : {};

  return {
    kpis: kpiData || {},
    targets,
    achievements,
    overallPerformance: {
      score: kpiData?.overallHealthIndex || 0,
      grade: getPerformanceGrade(kpiData?.overallHealthIndex || 0)
    }
  };
};

/**
 * Get year-over-year comparison
 */
const getYearOverYearComparison = async (currentYear, facilityFilter) => {
  const previousYear = currentYear - 1;

  const comparisonPipeline = [
    {
      $lookup: {
        from: 'facilities',
        localField: 'facilityId',
        foreignField: '_id',
        as: 'facility'
      }
    },
    { $unwind: '$facility' },
    { 
      $match: { 
        'reportingPeriod.year': { $in: [currentYear, previousYear] },
        status: 'approved',
        facility: facilityFilter
      } 
    },
    {
      $group: {
        _id: '$reportingPeriod.year',
        totalOPDPatients: { $sum: '$opd.totalPatients' },
        totalIPDAdmissions: { $sum: '$ipd.totalAdmissions' },
        totalDeliveries: { $sum: '$maternalHealth.institutionalDeliveries' },
        totalVaccinations: { $sum: '$immunization.totalVaccinations' },
        averagePerformanceScore: { $avg: '$performanceScore' }
      }
    }
  ];

  const yearComparison = await PerformanceEntry.aggregate(comparisonPipeline);
  
  const currentData = yearComparison.find(item => item._id === currentYear) || {};
  const previousData = yearComparison.find(item => item._id === previousYear) || {};

  const growthRates = {
    opdGrowth: calculateGrowthRate(previousData.totalOPDPatients, currentData.totalOPDPatients),
    ipdGrowth: calculateGrowthRate(previousData.totalIPDAdmissions, currentData.totalIPDAdmissions),
    deliveryGrowth: calculateGrowthRate(previousData.totalDeliveries, currentData.totalDeliveries),
    vaccinationGrowth: calculateGrowthRate(previousData.totalVaccinations, currentData.totalVaccinations),
    performanceGrowth: calculateGrowthRate(previousData.averagePerformanceScore, currentData.averagePerformanceScore)
  };

  return {
    currentYear: currentData,
    previousYear: previousData,
    growthRates
  };
};

/**
 * Calculate growth rate percentage
 */
const calculateGrowthRate = (previous, current) => {
  if (!previous || previous === 0) return current > 0 ? 100 : 0;
  return ((current - previous) / previous) * 100;
};

/**
 * Get performance grade based on score
 */
const getPerformanceGrade = (score) => {
  if (score >= 90) return 'A+';
  if (score >= 80) return 'A';
  if (score >= 70) return 'B';
  if (score >= 60) return 'C';
  if (score >= 50) return 'D';
  return 'F';
};

/**
 * @desc    Export report data
 * @route   GET /api/reports/export
 * @access  Private
 */
export const exportReport = asyncHandler(async (req, res) => {
  const { format = 'csv', reportType = 'monthly' } = req.query;
  
  // Get report data
  const reportData = await getReports(req, { json: () => {} });
  
  if (format === 'csv') {
    // Import CSV export service when needed
    const { exportToCSV } = await import('../services/export.service.js');
    const csvData = await exportToCSV(reportData.data, reportType);
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${reportType}_report_${Date.now()}.csv"`);
    res.send(csvData);
  } else if (format === 'pdf') {
    // Import PDF export service when needed
    const { exportToPDF } = await import('../services/export.service.js');
    const pdfBuffer = await exportToPDF(reportData.data, reportType);
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${reportType}_report_${Date.now()}.pdf"`);
    res.send(pdfBuffer);
  } else {
    throw new AppError('Unsupported export format', 400, 'UNSUPPORTED_FORMAT');
  }
});

export default {
  getReports,
  exportReport
};