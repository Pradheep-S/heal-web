import mongoose from 'mongoose';
import User from '../models/User.js';
import Facility from '../models/Facility.js';
import PerformanceEntry from '../models/PerformanceEntry.js';
import AuditLog from '../models/AuditLog.js';
import { config } from '../config/env.js';

const seedDatabase = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(config.mongodbUri);
    console.log('🔗 Connected to MongoDB');

    // Check if superadmin user already exists
    const existingSuperadmin = await User.findOne({ 
      email: 'superadmin@heal.gov.in'
    });

    if (existingSuperadmin) {
      console.log('👤 Demo users already exist');
      await mongoose.connection.close();
      return;
    }

    // Create superadmin user first (needed for facility creation)
    const superadminUser = new User({
      name: 'Super Administrator',
      email: 'superadmin@heal.gov.in',
      password: 'Heal@2024!',
      role: 'superadmin',
      state: 'All States',
      district: 'All Districts',
      subDistrict: 'All Sub Districts',
      isActive: true,
      emailVerified: true,
      profile: {
        phone: '+91-9876543210',
        department: 'Ministry of Health',
        designation: 'Chief Administrator',
        avatar: 'https://api.dicebear.com/6.x/avataaars/svg?seed=superadmin'
      }
    });

    await superadminUser.save();
    console.log('👤 Created superadmin user');

    // Indian states and districts data
    const statesData = [
      {
        state: 'Uttar Pradesh',
        districts: [
          {
            district: 'Lucknow',
            subDistricts: ['Lucknow Sadar', 'Mohanlalganj', 'Malihabad', 'Bakshi Ka Talab']
          },
          {
            district: 'Kanpur',
            subDistricts: ['Kanpur Nagar', 'Kanpur Dehat', 'Kalyanpur', 'Ghatampur']
          },
          {
            district: 'Agra',
            subDistricts: ['Agra Sadar', 'Fatehabad', 'Kiraoli', 'Bah']
          },
          {
            district: 'Varanasi',
            subDistricts: ['Varanasi Sadar', 'Pindra', 'Cholapur', 'Harahua']
          }
        ]
      },
      {
        state: 'Maharashtra',
        districts: [
          {
            district: 'Mumbai',
            subDistricts: ['Mumbai City', 'Mumbai Suburban', 'Andheri', 'Borivali']
          },
          {
            district: 'Pune',
            subDistricts: ['Pune City', 'Pimpri-Chinchwad', 'Maval', 'Mulshi']
          },
          {
            district: 'Nagpur',
            subDistricts: ['Nagpur Urban', 'Nagpur Rural', 'Kamptee', 'Hingna']
          }
        ]
      },
      {
        state: 'Karnataka',
        districts: [
          {
            district: 'Bengaluru',
            subDistricts: ['Bengaluru North', 'Bengaluru South', 'Bengaluru East', 'Anekal']
          },
          {
            district: 'Mysuru',
            subDistricts: ['Mysuru Sadar', 'Hunsur', 'Piriyapatna', 'Krishnarajanagara']
          }
        ]
      },
      {
        state: 'Tamil Nadu',
        districts: [
          {
            district: 'Chennai',
            subDistricts: ['Chennai North', 'Chennai South', 'Tambaram', 'Sholinganallur']
          },
          {
            district: 'Coimbatore',
            subDistricts: ['Coimbatore North', 'Coimbatore South', 'Pollachi', 'Mettupalayam']
          }
        ]
      },
      {
        state: 'West Bengal',
        districts: [
          {
            district: 'Kolkata',
            subDistricts: ['Kolkata', 'Dum Dum', 'Barrackpore', 'Alipore']
          },
          {
            district: 'Howrah',
            subDistricts: ['Howrah Sadar', 'Uluberia', 'Shyampur', 'Bagnan']
          }
        ]
      }
    ];

    // Facility types and their typical configurations
    const facilityTypes = [
      {
        type: 'Primary Health Centre',
        category: 'Government',
        typicalBeds: 10,
        typicalStaff: { doctors: 2, nurses: 4, paramedics: 3, support: 5 },
        commonServices: ['emergency', 'laboratory', 'pharmacy', 'maternity', 'immunization']
      },
      {
        type: 'Community Health Centre',
        category: 'Government',
        typicalBeds: 30,
        typicalStaff: { doctors: 4, nurses: 8, paramedics: 6, support: 10 },
        commonServices: ['emergency', 'laboratory', 'pharmacy', 'maternity', 'surgery', 'radiology']
      },
      {
        type: 'Sub District Hospital',
        category: 'Government',
        typicalBeds: 50,
        typicalStaff: { doctors: 8, nurses: 15, paramedics: 10, support: 20 },
        commonServices: ['emergency', 'laboratory', 'pharmacy', 'maternity', 'surgery', 'radiology', 'bloodBank']
      },
      {
        type: 'District Hospital',
        category: 'Government',
        typicalBeds: 100,
        typicalStaff: { doctors: 15, nurses: 30, paramedics: 20, support: 40 },
        commonServices: ['emergency', 'laboratory', 'pharmacy', 'maternity', 'surgery', 'radiology', 'bloodBank', 'pediatrics']
      },
      {
        type: 'Medical College Hospital',
        category: 'Government',
        typicalBeds: 500,
        typicalStaff: { doctors: 50, nurses: 100, paramedics: 75, support: 150 },
        commonServices: ['emergency', 'laboratory', 'pharmacy', 'maternity', 'surgery', 'radiology', 'bloodBank', 'pediatrics', 'telemedicine']
      },
      {
        type: 'Private Hospital',
        category: 'Private',
        typicalBeds: 75,
        typicalStaff: { doctors: 12, nurses: 25, paramedics: 15, support: 30 },
        commonServices: ['emergency', 'laboratory', 'pharmacy', 'maternity', 'surgery', 'radiology']
      }
    ];

    // Generate comprehensive facilities data
    const facilities = [];
    let facilityCounter = 1;

    for (const stateData of statesData) {
      for (const districtData of stateData.districts) {
        for (const subDistrict of districtData.subDistricts) {
          // Create 1-2 facilities per sub-district
          const numFacilities = Math.random() > 0.6 ? 2 : 1;
          
          for (let i = 0; i < numFacilities; i++) {
            const facilityTypeData = facilityTypes[Math.floor(Math.random() * facilityTypes.length)];
            const facilityCode = `${stateData.state.substring(0, 2).toUpperCase()}${facilityCounter.toString().padStart(4, '0')}`;
            
            // Add some variation to typical values
            const bedVariation = 0.7 + (Math.random() * 0.6); // 0.7 to 1.3 multiplier
            const staffVariation = 0.8 + (Math.random() * 0.4); // 0.8 to 1.2 multiplier
            
            const facility = new Facility({
              name: `${facilityTypeData.type} ${subDistrict}${i > 0 ? ` - ${i + 1}` : ''}`,
              code: facilityCode,
              type: facilityTypeData.type,
              category: facilityTypeData.category,
              address: {
                street: `${Math.floor(Math.random() * 999) + 1} ${facilityTypeData.type} Road`,
                city: subDistrict,
                district: districtData.district,
                state: stateData.state,
                pincode: `${Math.floor(Math.random() * 900000) + 100000}`,
                subDistrict: subDistrict
              },
              contact: {
                phone: `+91-${Math.floor(Math.random() * 9000000000) + 1000000000}`,
                email: `${facilityCode.toLowerCase()}@heal.gov.in`,
                website: facilityTypeData.category === 'Private' ? `www.${facilityCode.toLowerCase()}hospital.com` : undefined
              },
              capacity: {
                totalBeds: Math.floor(facilityTypeData.typicalBeds * bedVariation),
                opdCapacity: Math.floor((facilityTypeData.typicalBeds * bedVariation) * 2),
                ipdCapacity: Math.floor(facilityTypeData.typicalBeds * bedVariation),
                emergencyBeds: Math.floor((facilityTypeData.typicalBeds * bedVariation) * 0.1),
                icuBeds: Math.floor((facilityTypeData.typicalBeds * bedVariation) * 0.05)
              },
              services: {
                maternity: facilityTypeData.commonServices.includes('maternity'),
                pediatrics: facilityTypeData.commonServices.includes('pediatrics'),
                emergency: facilityTypeData.commonServices.includes('emergency'),
                surgery: facilityTypeData.commonServices.includes('surgery'),
                laboratory: facilityTypeData.commonServices.includes('laboratory'),
                radiology: facilityTypeData.commonServices.includes('radiology'),
                pharmacy: facilityTypeData.commonServices.includes('pharmacy'),
                bloodBank: facilityTypeData.commonServices.includes('bloodBank'),
                ambulance: Math.random() > 0.5,
                telemedicine: facilityTypeData.commonServices.includes('telemedicine') || Math.random() > 0.8
              },
              staff: {
                doctors: Math.floor(facilityTypeData.typicalStaff.doctors * staffVariation),
                nurses: Math.floor(facilityTypeData.typicalStaff.nurses * staffVariation),
                paramedics: Math.floor(facilityTypeData.typicalStaff.paramedics * staffVariation),
                support: Math.floor(facilityTypeData.typicalStaff.support * staffVariation)
              },
              schemes: {
                ayushman: Math.random() > 0.3,
                jssk: Math.random() > 0.4,
                rbsk: Math.random() > 0.5,
                ncd: Math.random() > 0.6,
                pmjay: Math.random() > 0.4,
                immunization: Math.random() > 0.2
              },
              geoLocation: {
                latitude: 20 + (Math.random() * 15), // Rough India latitude range
                longitude: 70 + (Math.random() * 25)  // Rough India longitude range
              },
              isActive: Math.random() > 0.05, // 95% active
              registrationDate: new Date(2020 + Math.floor(Math.random() * 4), Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1),
              createdBy: superadminUser._id,
              metadata: {
                establishmentYear: 1990 + Math.floor(Math.random() * 34),
                accreditation: Math.random() > 0.7 ? ['NABH', 'NABL', 'JCI'][Math.floor(Math.random() * 3)] : undefined,
                nhm: facilityTypeData.category === 'Government',
                tags: [facilityTypeData.type, districtData.district, stateData.state],
                notes: `${facilityTypeData.type} serving ${subDistrict} area`
              }
            });

            facilities.push(facility);
            facilityCounter++;
          }
        }
      }
    }

    // Save all facilities
    await Facility.insertMany(facilities);
    console.log(`🏥 Created ${facilities.length} facilities across ${statesData.length} states`);

    // Create comprehensive user data
    const users = [];
    
    // Create admin users for each state
    for (const stateData of statesData) {
      const stateAdmin = new User({
        name: `${stateData.state} State Administrator`,
        email: `admin.${stateData.state.toLowerCase().replace(/\s+/g, '')}@heal.gov.in`,
        password: 'Heal@2024!',
        role: 'admin',
        state: stateData.state,
        isActive: true,
        emailVerified: true,
        profile: {
          phone: `+91-${Math.floor(Math.random() * 9000000000) + 1000000000}`,
          department: 'State Health Department',
          designation: 'State Administrator'
        }
      });
      users.push(stateAdmin);

      const stateOfficer = new User({
        name: `${stateData.state} State Officer`,
        email: `state.${stateData.state.toLowerCase().replace(/\s+/g, '')}@heal.gov.in`,
        password: 'Heal@2024!',
        role: 'state',
        state: stateData.state,
        isActive: true,
        emailVerified: true,
        profile: {
          phone: `+91-${Math.floor(Math.random() * 9000000000) + 1000000000}`,
          department: 'State Health Department',
          designation: 'State Health Officer'
        }
      });
      users.push(stateOfficer);

      // Create district users
      for (const districtData of stateData.districts) {
        const districtOfficer = new User({
          name: `${districtData.district} District Officer`,
          email: `district.${districtData.district.toLowerCase().replace(/\s+/g, '')}@heal.gov.in`,
          password: 'Heal@2024!',
          role: 'district',
          state: stateData.state,
          district: districtData.district,
          isActive: true,
          emailVerified: true,
          profile: {
            phone: `+91-${Math.floor(Math.random() * 9000000000) + 1000000000}`,
            department: 'District Health Department',
            designation: 'District Health Officer'
          }
        });
        users.push(districtOfficer);

        // Create sub-district users
        for (const subDistrict of districtData.subDistricts) {
          const subDistrictOfficer = new User({
            name: `${subDistrict} Sub-District Officer`,
            email: `subdistrict.${subDistrict.toLowerCase().replace(/\s+/g, '')}@heal.gov.in`,
            password: 'Heal@2024!',
            role: 'sub_district',
            state: stateData.state,
            district: districtData.district,
            subDistrict: subDistrict,
            isActive: true,
            emailVerified: true,
            profile: {
              phone: `+91-${Math.floor(Math.random() * 9000000000) + 1000000000}`,
              department: 'Sub-District Health Office',
              designation: 'Block Health Officer'
            }
          });
          users.push(subDistrictOfficer);
        }
      }
    }

    // Create faculty users for each facility
    const facultyNames = [
      'Dr. Rajesh Kumar', 'Dr. Priya Sharma', 'Dr. Amit Singh', 'Dr. Sunita Patel',
      'Dr. Vikram Gupta', 'Dr. Meera Jain', 'Dr. Suresh Reddy', 'Dr. Kavita Nair',
      'Dr. Ashok Verma', 'Dr. Deepika Agarwal', 'Dr. Manoj Yadav', 'Dr. Ritu Chopra',
      'Dr. Sanjay Mishra', 'Dr. Anjali Saxena', 'Dr. Vinod Tiwari', 'Dr. Neha Khanna'
    ];

    for (let i = 0; i < facilities.length && i < 200; i++) { // Limit to prevent too many users
      const facility = facilities[i];
      const randomName = facultyNames[Math.floor(Math.random() * facultyNames.length)];
      
      const facultyUser = new User({
        name: randomName,
        email: `faculty.${facility.code.toLowerCase()}@heal.gov.in`,
        password: 'Heal@2024!',
        role: 'faculty',
        state: facility.address.state,
        district: facility.address.district,
        subDistrict: facility.address.subDistrict,
        facilityId: facility._id,
        isActive: Math.random() > 0.1, // 90% active
        emailVerified: true,
        lastLogin: new Date(Date.now() - Math.floor(Math.random() * 30 * 24 * 60 * 60 * 1000)), // Random login in last 30 days
        profile: {
          phone: `+91-${Math.floor(Math.random() * 9000000000) + 1000000000}`,
          department: ['General Medicine', 'Pediatrics', 'Obstetrics', 'Surgery', 'Emergency'][Math.floor(Math.random() * 5)],
          designation: ['Senior Medical Officer', 'Medical Officer', 'Specialist Doctor', 'Chief Medical Officer'][Math.floor(Math.random() * 4)]
        }
      });
      users.push(facultyUser);
    }

    await User.insertMany(users);
    console.log(`👤 Created ${users.length + 1} users across all levels`);

    // Create sample facility for backward compatibility
    const sampleFacility = facilities.find(f => f.type === 'Primary Health Centre') || facilities[0];
    console.log('🏥 Sample facility created for compatibility');

    const allDemoUsers = [
      {
        name: 'Super Administrator',
        email: 'superadmin@heal.gov.in',
        password: 'Heal@2024!',
        role: 'superadmin'
      },
      {
        name: 'System Administrator',
        email: 'admin@heal.gov.in',
        password: 'Heal@2024!',
        role: 'admin',
        state: 'Uttar Pradesh',
        district: 'Lucknow',
        subDistrict: 'Lucknow Sadar'
      },
      {
        name: 'State Officer',
        email: 'state@heal.gov.in',
        password: 'Heal@2024!',
        role: 'state',
        state: 'Uttar Pradesh'
      },
      {
        name: 'District Officer',
        email: 'district@heal.gov.in',
        password: 'Heal@2024!',
        role: 'district',
        state: 'Uttar Pradesh',
        district: 'Lucknow'
      },
      {
        name: 'Sub District Officer',
        email: 'subdistrict@heal.gov.in',
        password: 'Heal@2024!',
        role: 'sub_district',
        state: 'Uttar Pradesh',
        district: 'Lucknow',
        subDistrict: 'Lucknow Sadar'
      },
      {
        name: 'Faculty Member',
        email: 'faculty@heal.gov.in',
        password: 'Heal@2024!',
        role: 'faculty',
        state: 'Uttar Pradesh',
        district: 'Lucknow',
        subDistrict: 'Lucknow Sadar',
        facilityId: sampleFacility._id
      }
    ];

    // Create main demo users for easy testing
    for (const userData of allDemoUsers.slice(1)) { // Skip superadmin as it's already created
      const existingUser = await User.findOne({ email: userData.email });
      if (!existingUser) {
        const user = new User({
          ...userData,
          isActive: true,
          emailVerified: true,
          profile: {
            phone: '+91-9876543210',
            department: 'Health Department',
            designation: userData.role.charAt(0).toUpperCase() + userData.role.slice(1)
          }
        });
        
        await user.save();
        console.log(`👤 Created main demo ${userData.role} user: ${userData.email}`);
      }
    }

    // Generate realistic performance entries for the last 6 months
    console.log('📊 Creating performance entries...');
    const performanceEntries = [];
    const currentDate = new Date();
    
    // Get a subset of facilities for performance entries (to avoid too much data)
    const activeFacilities = facilities.filter(f => f.isActive).slice(0, 50);
    
    for (const facility of activeFacilities) {
      // Generate data for last 6 months
      for (let monthsBack = 0; monthsBack < 6; monthsBack++) {
        const entryDate = new Date();
        entryDate.setMonth(entryDate.getMonth() - monthsBack);
        
        const month = entryDate.getMonth() + 1;
        const year = entryDate.getFullYear();
        
        // Get a faculty user from this facility
        const facultyUser = users.find(u => 
          u.facilityId && u.facilityId.toString() === facility._id.toString()
        ) || users.find(u => u.role === 'faculty');
        
        if (!facultyUser) continue;
        
        // Generate realistic data based on facility type and size
        const facilitySize = facility.capacity.totalBeds || 10;
        const opdMultiplier = facilitySize * (2 + Math.random() * 3); // 2-5x beds for OPD
        const basePatients = Math.floor(opdMultiplier * (20 + Math.random() * 30)); // 20-50 patients per bed per month
        
        const performanceEntry = new PerformanceEntry({
          facilityId: facility._id,
          reportingPeriod: { month, year },
          
          opd: {
            totalPatients: basePatients + Math.floor(Math.random() * 100),
            newPatients: Math.floor(basePatients * 0.6 + Math.random() * basePatients * 0.2),
            revisitPatients: Math.floor(basePatients * 0.3 + Math.random() * basePatients * 0.2),
            pediatricPatients: Math.floor(basePatients * (0.2 + Math.random() * 0.15)),
            geriatricPatients: Math.floor(basePatients * (0.1 + Math.random() * 0.1)),
            emergencyPatients: Math.floor(basePatients * (0.05 + Math.random() * 0.1))
          },
          
          ipd: {
            totalAdmissions: Math.floor(facilitySize * (2 + Math.random() * 4)),
            totalDischarges: Math.floor(facilitySize * (2 + Math.random() * 4)),
            averageLengthOfStay: 3 + Math.random() * 5,
            bedOccupancyRate: 60 + Math.random() * 30,
            maternityDeliveries: facility.services.maternity ? Math.floor(5 + Math.random() * 20) : 0,
            surgeries: facility.services.surgery ? Math.floor(2 + Math.random() * 15) : 0
          },
          
          immunization: {
            bcg: Math.floor(10 + Math.random() * 30),
            opv: Math.floor(10 + Math.random() * 30),
            dpt: Math.floor(10 + Math.random() * 30),
            measles: Math.floor(8 + Math.random() * 25),
            hepatitisB: Math.floor(12 + Math.random() * 35),
            tetanus: Math.floor(5 + Math.random() * 20),
            totalVaccinations: Math.floor(60 + Math.random() * 150)
          },
          
          maternalHealth: {
            ancRegistrations: facility.services.maternity ? Math.floor(15 + Math.random() * 35) : 0,
            ancCheckups: facility.services.maternity ? Math.floor(30 + Math.random() * 70) : 0,
            institutionalDeliveries: facility.services.maternity ? Math.floor(10 + Math.random() * 25) : 0,
            homeDeliveries: Math.floor(Math.random() * 5),
            pncCheckups: facility.services.maternity ? Math.floor(8 + Math.random() * 20) : 0,
            maternalDeaths: Math.random() > 0.9 ? 1 : 0
          },
          
          childHealth: {
            infantDeaths: Math.random() > 0.9 ? Math.floor(Math.random() * 2) : 0,
            neonatalDeaths: Math.random() > 0.95 ? 1 : 0,
            underFiveDeaths: Math.random() > 0.9 ? Math.floor(Math.random() * 3) : 0,
            malnourishedChildren: Math.floor(5 + Math.random() * 15),
            growthMonitoring: Math.floor(20 + Math.random() * 50)
          },
          
          familyPlanning: {
            newAcceptors: Math.floor(5 + Math.random() * 15),
            sterilizations: Math.floor(Math.random() * 5),
            iudInsertions: Math.floor(2 + Math.random() * 8),
            condomDistribution: Math.floor(50 + Math.random() * 150),
            oralPillDistribution: Math.floor(30 + Math.random() * 80)
          },
          
          diseases: {
            malaria: Math.floor(Math.random() * 10),
            dengue: Math.floor(Math.random() * 5),
            typhoid: Math.floor(Math.random() * 8),
            tuberculosis: Math.floor(Math.random() * 12),
            hepatitis: Math.floor(Math.random() * 6),
            diarrhea: Math.floor(5 + Math.random() * 20),
            pneumonia: Math.floor(3 + Math.random() * 15),
            covid19: Math.floor(Math.random() * 25)
          },
          
          ncd: {
            diabetes: Math.floor(basePatients * 0.05 + Math.random() * basePatients * 0.03),
            hypertension: Math.floor(basePatients * 0.08 + Math.random() * basePatients * 0.04),
            heartDisease: Math.floor(basePatients * 0.02 + Math.random() * basePatients * 0.02),
            stroke: Math.floor(Math.random() * 3),
            cancer: Math.floor(Math.random() * 2),
            mentalHealth: Math.floor(basePatients * 0.03 + Math.random() * basePatients * 0.02)
          },
          
          schemes: {
            ayushman: {
              beneficiariesServed: facility.schemes.ayushman ? Math.floor(10 + Math.random() * 40) : 0,
              claimsProcessed: facility.schemes.ayushman ? Math.floor(5 + Math.random() * 25) : 0,
              amountClaimed: facility.schemes.ayushman ? Math.floor((50000 + Math.random() * 200000)) : 0
            },
            jssk: {
              beneficiariesServed: facility.schemes.jssk ? Math.floor(8 + Math.random() * 20) : 0,
              freeDeliveries: facility.schemes.jssk && facility.services.maternity ? Math.floor(3 + Math.random() * 12) : 0,
              transportSupport: facility.schemes.jssk ? Math.floor(5 + Math.random() * 15) : 0
            },
            rbsk: {
              childrenScreened: facility.schemes.rbsk ? Math.floor(20 + Math.random() * 80) : 0,
              defectsIdentified: facility.schemes.rbsk ? Math.floor(Math.random() * 8) : 0,
              treatmentProvided: facility.schemes.rbsk ? Math.floor(Math.random() * 5) : 0
            }
          },
          
          quality: {
            infectionRate: Math.random() * 5, // 0-5%
            patientSatisfactionScore: 70 + Math.random() * 25, // 70-95%
            mortalityRate: Math.random() * 3, // 0-3%
            readmissionRate: Math.random() * 8 // 0-8%
          },
          
          financial: {
            revenue: Math.floor(100000 + Math.random() * 500000),
            expenditure: Math.floor(80000 + Math.random() * 400000),
            govtAllocated: Math.floor(200000 + Math.random() * 800000),
            govtUtilized: Math.floor(150000 + Math.random() * 600000)
          },
          
          status: monthsBack < 2 ? 'approved' : (Math.random() > 0.2 ? 'approved' : 'submitted'),
          submittedAt: new Date(entryDate.getTime() + 7 * 24 * 60 * 60 * 1000), // 7 days after month end
          approvedAt: monthsBack >= 2 || Math.random() > 0.2 ? new Date(entryDate.getTime() + 14 * 24 * 60 * 60 * 1000) : null,
          enteredBy: facultyUser._id,
          dataSource: ['manual', 'csv_import', 'mobile_app'][Math.floor(Math.random() * 3)],
          notes: Math.random() > 0.7 ? 'Data verified and approved' : undefined
        });
        
        performanceEntries.push(performanceEntry);
      }
    }
    
    await PerformanceEntry.insertMany(performanceEntries);
    console.log(`📊 Created ${performanceEntries.length} performance entries`);

    // Generate audit logs for realistic system activity
    console.log('📝 Creating audit logs...');
    const auditLogs = [];
    const auditActions = ['LOGIN', 'LOGOUT', 'CREATE', 'UPDATE', 'VIEW', 'EXPORT', 'APPROVE'];
    const resourceTypes = ['User', 'Facility', 'PerformanceEntry', 'Report'];
    
    // Generate logs for the last 30 days
    for (let daysBack = 0; daysBack < 30; daysBack++) {
      const logDate = new Date();
      logDate.setDate(logDate.getDate() - daysBack);
      
      // 5-15 random activities per day
      const dailyActivities = 5 + Math.floor(Math.random() * 10);
      
      for (let activity = 0; activity < dailyActivities; activity++) {
        const randomUser = users[Math.floor(Math.random() * Math.min(users.length, 50))]; // Limit to first 50 users
        if (!randomUser) continue;
        
        const action = auditActions[Math.floor(Math.random() * auditActions.length)];
        const resourceType = resourceTypes[Math.floor(Math.random() * resourceTypes.length)];
        
        // Generate realistic timestamps throughout the day (working hours)
        const activityTime = new Date(logDate);
        activityTime.setHours(9 + Math.floor(Math.random() * 10)); // 9 AM to 7 PM
        activityTime.setMinutes(Math.floor(Math.random() * 60));
        
        const auditLog = new AuditLog({
          action,
          resource: {
            type: resourceType,
            id: resourceType === 'Facility' ? facilities[Math.floor(Math.random() * Math.min(facilities.length, 20))]._id :
               resourceType === 'PerformanceEntry' ? performanceEntries[Math.floor(Math.random() * Math.min(performanceEntries.length, 50))]?._id :
               randomUser._id,
            name: resourceType === 'Facility' ? facilities[Math.floor(Math.random() * Math.min(facilities.length, 20))].name :
                  resourceType === 'User' ? randomUser.name : 
                  `${resourceType} Entry`
          },
          user: {
            id: randomUser._id,
            email: randomUser.email,
            role: randomUser.role,
            name: randomUser.name
          },
          session: {
            sessionId: `session_${Math.random().toString(36).substr(2, 9)}`,
            ipAddress: `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
            userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            requestId: `req_${Math.random().toString(36).substr(2, 9)}`
          },
          metadata: {
            facility: randomUser.facilityId ? {
              id: randomUser.facilityId,
              name: facilities.find(f => f._id.toString() === randomUser.facilityId?.toString())?.name,
              code: facilities.find(f => f._id.toString() === randomUser.facilityId?.toString())?.code
            } : undefined,
            location: {
              district: randomUser.district,
              state: randomUser.state,
              subDistrict: randomUser.subDistrict
            },
            endpoint: action === 'LOGIN' ? '/api/auth/login' : 
                     action === 'LOGOUT' ? '/api/auth/logout' :
                     `/api/${resourceType.toLowerCase()}s`,
            method: action === 'VIEW' ? 'GET' : 
                   action === 'CREATE' ? 'POST' : 
                   action === 'UPDATE' ? 'PUT' : 'GET',
            statusCode: Math.random() > 0.05 ? 200 : [400, 401, 403, 500][Math.floor(Math.random() * 4)],
            responseTime: 100 + Math.floor(Math.random() * 500),
            severity: action === 'DELETE' ? 'HIGH' : 
                     ['UPDATE', 'CREATE'].includes(action) ? 'MEDIUM' : 'LOW'
          },
          result: {
            success: Math.random() > 0.05,
            duration: 50 + Math.floor(Math.random() * 200)
          },
          createdAt: activityTime
        });
        
        auditLogs.push(auditLog);
      }
    }
    
    await AuditLog.insertMany(auditLogs);
    console.log(`📝 Created ${auditLogs.length} audit log entries`);

    console.log('\n✅ Database seeded successfully with comprehensive data!');
    console.log('\n📈 Data Summary:');
    console.log(`- ${facilities.length} healthcare facilities`);
    console.log(`- ${users.length + 1} users across all hierarchy levels`);
    console.log(`- ${performanceEntries.length} performance entries (last 6 months)`);
    console.log(`- ${auditLogs.length} audit log entries (last 30 days)`);
    console.log(`- Coverage: ${statesData.length} states with multiple districts and sub-districts`);
    
    console.log('\n📋 Main Demo Login Credentials:');
    allDemoUsers.forEach(user => {
      console.log(`${user.role.charAt(0).toUpperCase() + user.role.slice(1)}:`);
      console.log(`  Email: ${user.email}`);
      console.log(`  Password: ${user.password}`);
      console.log('');
    });
    console.log('🌐 You can now login at the frontend with realistic data!');

    console.log('\n✅ Database seeded successfully!');
    console.log('\n📋 Demo Login Credentials:');
    allUsers.forEach(user => {
      console.log(`${user.role.charAt(0).toUpperCase() + user.role.slice(1)}:`);
      console.log(`  Email: ${user.email}`);
      console.log(`  Password: ${user.password}`);
      console.log('');
    });
    console.log('🌐 You can now login at the frontend!');

  } catch (error) {
    console.error('❌ Error seeding database:', error);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 Disconnected from MongoDB');
    process.exit(0);
  }
};

seedDatabase();