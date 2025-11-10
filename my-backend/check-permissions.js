const { GoogleAuth } = require('google-auth-library');
const admin = require('firebase-admin');

console.log('🔐 Checking Service Account Permissions - FIXED VERSION\n');
console.log('='.repeat(50));

async function checkPermissions() {
  try {
    // 1. Check service account file exists and is valid
    console.log('1. 📁 CHECKING SERVICE ACCOUNT FILE...');
    const serviceAccount = require('./serviceAccountKey.json');
    console.log('   ✅ Service account file loaded successfully');
    console.log('   Project ID:', serviceAccount.project_id);
    console.log('   Client Email:', serviceAccount.client_email);
    console.log('   Private Key ID:', serviceAccount.private_key_id);

    // 2. Check system time (important for JWT tokens)
    console.log('\n2. ⏰ CHECKING SYSTEM TIME...');
    console.log('   Current system time:', new Date().toISOString());
    console.log('   Local time:', new Date().toString());

    // 3. Test Firebase Admin with PROPER app management
    console.log('\n3. 🔥 TESTING FIREBASE ADMIN (FIXED)...');
    
    // Clean up any existing apps first
    if (admin.apps.length > 0) {
      console.log('   🧹 Cleaning up existing Firebase apps...');
      for (const app of admin.apps) {
        await app.delete();
      }
    }

    // Method 1: Standard initialization with error handling
    console.log('\n   Method 1: Standard Service Account...');
    try {
      const app1 = admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        databaseURL: `https://${serviceAccount.project_id}.firebaseio.com`
      }, 'test-app-1');

      const db = app1.firestore();
      
      // Simple test without complex timestamp
      const testRef = db.collection('_permission_test').doc('test1');
      await testRef.set({ 
        test: true, 
        method: 'Standard Service Account',
        simpleTimestamp: new Date().toISOString()
      });
      console.log('   ✅ Write operation: SUCCESS');
      
      const doc = await testRef.get();
      console.log('   ✅ Read operation: SUCCESS');
      console.log('   Document data:', doc.data());
      
      await testRef.delete();
      console.log('   ✅ Delete operation: SUCCESS');
      
      console.log('   🎉 Method 1: ALL OPERATIONS SUCCESSFUL');
      
      // Clean up
      await app1.delete();
      
    } catch (error) {
      console.log('   ❌ Method 1 failed:', error.message);
      console.log('   Error code:', error.code);
      
      // Clean up on failure
      try {
        const app = admin.app('test-app-1');
        await app.delete();
      } catch (e) {
        // Ignore cleanup errors
      }
    }

    // Method 2: Simple initialization without server timestamp
    console.log('\n   Method 2: Simple Initialization...');
    try {
      const app2 = admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
        // No databaseURL to test basic initialization
      }, 'test-app-2');

      const db = app2.firestore();
      
      // Test with simple data (no server timestamp)
      const testRef = db.collection('_simple_test').doc('test2');
      await testRef.set({ 
        test: true,
        message: 'Simple test without server timestamp',
        clientTime: new Date().toISOString()
      });
      console.log('   ✅ Simple write: SUCCESS');
      
      const doc = await testRef.get();
      console.log('   ✅ Simple read: SUCCESS');
      
      await testRef.delete();
      console.log('   ✅ Simple delete: SUCCESS');
      
      console.log('   🎉 Method 2: SIMPLE OPERATIONS SUCCESSFUL');
      
      // Clean up
      await app2.delete();
      
    } catch (error) {
      console.log('   ❌ Method 2 failed:', error.message);
      console.log('   Error code:', error.code);
      
      // Clean up on failure
      try {
        const app = admin.app('test-app-2');
        await app.delete();
      } catch (e) {
        // Ignore cleanup errors
      }
    }

    // Method 3: Test with environment variable
    console.log('\n   Method 3: Environment Variable Method...');
    try {
      process.env.GOOGLE_APPLICATION_CREDENTIALS = './serviceAccountKey.json';
      
      const app3 = admin.initializeApp({
        credential: admin.credential.applicationDefault()
      }, 'test-app-3');

      const db = app3.firestore();
      
      const testRef = db.collection('_env_test').doc('test3');
      await testRef.set({ 
        test: true,
        method: 'Environment Variable',
        time: new Date().toISOString()
      });
      console.log('   ✅ Environment write: SUCCESS');
      
      const doc = await testRef.get();
      console.log('   ✅ Environment read: SUCCESS');
      
      await testRef.delete();
      console.log('   ✅ Environment delete: SUCCESS');
      
      console.log('   🎉 Method 3: ENVIRONMENT METHOD SUCCESSFUL');
      
      // Clean up
      await app3.delete();
      
    } catch (error) {
      console.log('   ❌ Method 3 failed:', error.message);
      console.log('   Error code:', error.code);
      
      // Clean up on failure
      try {
        const app = admin.app('test-app-3');
        await app.delete();
      } catch (e) {
        // Ignore cleanup errors
      }
    }

    console.log('\n' + '='.repeat(50));
    console.log('📋 DIAGNOSTIC COMPLETED!');
    
  } catch (error) {
    console.log('\n❌ DIAGNOSTIC FAILED:');
    console.log('   Error:', error.message);
  }
}

// Run the diagnostic
checkPermissions();