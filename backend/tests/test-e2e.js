const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const app = require('../src/app');

const TEST_PORT = 5008;
let server;

function makeRequest(options, postData = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => {
        const bodyBuffer = Buffer.concat(chunks);
        let parsed = null;
        try {
          parsed = JSON.parse(bodyBuffer.toString());
        } catch (e) {
          parsed = bodyBuffer;
        }
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: parsed,
          rawBuffer: bodyBuffer
        });
      });
    });

    req.on('error', reject);

    if (postData) {
      req.write(postData);
    }
    req.end();
  });
}

// Helper to construct multipart/form-data buffer for file upload
function buildMultipartBody(boundary, filename, fileBuffer) {
  const crlf = '\r\n';
  const postData = [];

  postData.push(Buffer.from(`--${boundary}${crlf}`));
  postData.push(
    Buffer.from(`Content-Disposition: form-data; name="file"; filename="${filename}"${crlf}`)
  );
  postData.push(Buffer.from(`Content-Type: text/plain${crlf}${crlf}`));
  postData.push(fileBuffer);
  postData.push(Buffer.from(`${crlf}--${boundary}--${crlf}`));

  return Buffer.concat(postData);
}

async function runE2ETests() {
  console.log('\n======================================================');
  console.log('🚀 Starting Full-Stack End-to-End API Integration Test');
  console.log('   (100% Anonymous Universal File Conversion)');
  console.log('======================================================\n');

  server = app.listen(TEST_PORT);
  console.log(`[Test Server] Running on http://localhost:${TEST_PORT}`);

  const testSessionId = `test_session_${Date.now()}`;

  try {
    // 1. Health check
    console.log('1. Testing /api/health...');
    const health = await makeRequest({
      hostname: 'localhost',
      port: TEST_PORT,
      path: '/api/health',
      method: 'GET'
    });
    assert.strictEqual(health.statusCode, 200);
    assert.strictEqual(health.body.status, 'healthy');
    assert.strictEqual(health.body.anonymousOnly, true);
    console.log('  Health check: PASSED');

    // 2. Supported conversions
    console.log('2. Testing GET /api/conversions/supported...');
    const supported = await makeRequest({
      hostname: 'localhost',
      port: TEST_PORT,
      path: '/api/conversions/supported',
      method: 'GET'
    });
    assert.strictEqual(supported.statusCode, 200);
    assert(supported.body.data.categories.length >= 6);
    console.log('  Supported metadata: PASSED');

    // 3. File Upload (Valid TXT file)
    console.log('3. Testing POST /api/conversions/upload with valid file...');
    const sampleText = Buffer.from('Integration test text file for FormatShift PDF converter.');
    const boundary = '----FormatShiftBoundary' + Date.now();
    const multipartBody = buildMultipartBody(boundary, 'test_doc.txt', sampleText);

    const uploadRes = await makeRequest(
      {
        hostname: 'localhost',
        port: TEST_PORT,
        path: '/api/conversions/upload',
        method: 'POST',
        headers: {
          'Content-Type': `multipart/form-data; boundary=${boundary}`,
          'Content-Length': multipartBody.length,
          'X-Session-ID': testSessionId
        }
      },
      multipartBody
    );
    assert.strictEqual(uploadRes.statusCode, 200);
    assert(uploadRes.body.file.storageKey);
    assert(uploadRes.body.file.supportedTargets.includes('pdf'));
    const storageKey = uploadRes.body.file.storageKey;
    console.log('  File Upload & Content Validation: PASSED');

    // 4. File Upload (Invalid Spoofed File -> Rejected with 400)
    console.log('4. Testing POST /api/conversions/upload rejection on spoofed file...');
    const fakeJpgData = Buffer.from('Plain text claiming to be an image');
    const fakeBoundary = '----FakeBoundary' + Date.now();
    const fakeMultipart = buildMultipartBody(fakeBoundary, 'spoofed.jpg', fakeJpgData);

    const badUploadRes = await makeRequest(
      {
        hostname: 'localhost',
        port: TEST_PORT,
        path: '/api/conversions/upload',
        method: 'POST',
        headers: {
          'Content-Type': `multipart/form-data; boundary=${fakeBoundary}`,
          'Content-Length': fakeMultipart.length
        }
      },
      fakeMultipart
    );
    assert.strictEqual(badUploadRes.statusCode, 400);
    assert.strictEqual(badUploadRes.body.success, false);
    console.log('  Spoofed Upload Security Rejection: PASSED');

    // 5. Convert file TXT -> PDF (Anonymous execution)
    console.log('5. Testing POST /api/conversions/convert (TXT -> PDF)...');
    const convertPayload = JSON.stringify({
      storageKey,
      originalFilename: 'test_doc.txt',
      targetFormat: 'pdf',
      sessionReference: testSessionId
    });
    const convertRes = await makeRequest(
      {
        hostname: 'localhost',
        port: TEST_PORT,
        path: '/api/conversions/convert',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(convertPayload),
          'X-Session-ID': testSessionId
        }
      },
      convertPayload
    );
    assert.strictEqual(convertRes.statusCode, 200);
    assert.strictEqual(convertRes.body.data.status, 'completed');
    assert.strictEqual(convertRes.body.data.convertedFilename, 'test_doc.pdf');
    const conversionId = convertRes.body.data.conversionId;
    assert(conversionId);
    console.log('  File Conversion Execution: PASSED (Public ID issued)');

    // 6. Query Job Status via Public Conversion ID
    console.log(`6. Testing GET /api/conversions/${conversionId}/status...`);
    const statusRes = await makeRequest({
      hostname: 'localhost',
      port: TEST_PORT,
      path: `/api/conversions/${conversionId}/status`,
      method: 'GET'
    });
    assert.strictEqual(statusRes.statusCode, 200);
    assert.strictEqual(statusRes.body.data.status, 'completed');
    assert.strictEqual(statusRes.body.data.downloadAvailable, true);
    console.log('  Conversion Status Query: PASSED');

    // 7. Download Converted PDF
    console.log(`7. Testing GET /api/conversions/${conversionId}/download...`);
    const downloadRes = await makeRequest({
      hostname: 'localhost',
      port: TEST_PORT,
      path: `/api/conversions/${conversionId}/download`,
      method: 'GET'
    });
    assert.strictEqual(downloadRes.statusCode, 200);
    // Verify genuine PDF header (%PDF)
    const pdfMagic = downloadRes.rawBuffer.slice(0, 4).toString();
    assert.strictEqual(pdfMagic, '%PDF');
    console.log('  File Download & Content Integrity: PASSED (Valid %PDF received)');

    // 8. Anonymous Session History Retrieval
    console.log('8. Testing GET /api/history/recent...');
    const histRes = await makeRequest({
      hostname: 'localhost',
      port: TEST_PORT,
      path: '/api/history/recent',
      method: 'GET',
      headers: {
        'X-Session-ID': testSessionId
      }
    });
    assert.strictEqual(histRes.statusCode, 200);
    assert(histRes.body.data.length >= 1);
    const historyItem = histRes.body.data.find((h) => h.publicConversionId === conversionId);
    assert(historyItem);
    assert.strictEqual(historyItem.status, 'completed');
    console.log('  Anonymous Session History: PASSED');

    // 9. Delete Conversion & Storage Purge
    console.log(`9. Testing DELETE /api/conversions/${conversionId}...`);
    const deleteRes = await makeRequest({
      hostname: 'localhost',
      port: TEST_PORT,
      path: `/api/conversions/${conversionId}`,
      method: 'DELETE'
    });
    assert.strictEqual(deleteRes.statusCode, 200);
    console.log('  Conversion Deletion & Storage Purge: PASSED');

    // 10. Verify Download After Deletion Fails with 400/404
    console.log(`10. Verifying download after deletion returns error...`);
    const postDeleteRes = await makeRequest({
      hostname: 'localhost',
      port: TEST_PORT,
      path: `/api/conversions/${conversionId}/download`,
      method: 'GET'
    });
    assert(postDeleteRes.statusCode === 400 || postDeleteRes.statusCode === 404);
    console.log('  Post-deletion Access Block: PASSED');

    console.log('\n======================================================');
    console.log('🎉 ALL 10 END-TO-END ANONYMOUS INTEGRATION TESTS PASSED!');
    console.log('======================================================\n');
  } catch (err) {
    console.error('❌ E2E Test Failure:', err);
    process.exitCode = 1;
  } finally {
    server.close(async () => {
      try {
        const { getPool } = require('../src/config/database');
        const pool = getPool();
        if (pool) await pool.end();
      } catch (e) {}
      process.exit(process.exitCode || 0);
    });
  }
}

runE2ETests();
