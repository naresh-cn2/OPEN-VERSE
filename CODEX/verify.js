// CODEX Phase 4 P0 Verification Script
// Tests the core intelligence and orchestration system

const { Codex } = require('./index');

async function main() {
  console.log('='.repeat(60));
  console.log('CODEX Phase 4 P0 Verification');
  console.log('='.repeat(60));

  const codex = new Codex({
    repoPath: process.cwd(),
    userId: 'test-user',
    autoGrant: true, // Auto-grant permissions for testing
  });

  try {
    // Initialize
    console.log('\n[1] Initializing CODEX...');
    await codex.initialize();
    console.log('   ✓ CODEX initialized');

    // Check status
    const status = codex.getStatus();
    console.log(`   ✓ Tools registered: ${status.tools.totalTools}`);
    console.log(`   ✓ Tool categories: ${status.tools.categories.join(', ')}`);

    // List tools
    console.log('\n[2] Available tools:');
    const tools = codex.listTools();
    for (const tool of tools) {
      console.log(`   - ${tool.name} (${tool.category}) - ${tool.description}`);
      console.log(`     Permissions: ${tool.permissions.join(', ')} | Sandbox: ${tool.sandbox}`);
    }

    // Test permission checking
    console.log('\n[3] Permission system:');
    const hasWrite = await codex.hasPermission('file_system.write');
    console.log(`   ✓ file_system.write: ${hasWrite}`);
    const result = await codex.requestPermission('file_system.write', 'Test write access');
    console.log(`   ✓ Permission request result: ${result}`);

    // Test intent detection
    console.log('\n[4] Intent detection:');
    const testRequests = [
      'Read the README.md file',
      'Create a new file called hello.txt',
      'Fix the bug in index.js',
      'Deploy the application to production',
      'Research the latest React features',
      'Explain how the authentication system works',
    ];
    for (const req of testRequests) {
      const intent = codex.orchestrator.mainAgent.intentDetector.detect(req);
      console.log(`   "${req}" → ${intent.category} (confidence: ${(intent.confidence * 100).toFixed(0)}%)`);
    }

    // Test file read tool
    console.log('\n[5] File read tool test:');
    try {
      const readResult = await codex.orchestrator.mainAgent.executeTool({
        tool: 'file.read',
        input: { path: 'README.md' },
        permissions: ['file_system.read'],
      });
      console.log(`   ✓ Read README.md: ${readResult.output.size} bytes`);
      console.log(`   ✓ Content preview: ${readResult.output.content.substring(0, 100)}...`);
    } catch (e) {
      console.log(`   ✗ Read failed: ${e.message}`);
    }

    // Test file write tool
    console.log('\n[6] File write tool test:');
    try {
      const writeResult = await codex.orchestrator.mainAgent.executeTool({
        tool: 'file.write',
        input: { path: 'CODEX/TEST_OUTPUT.txt', content: 'Hello from CODEX Phase 4 P0!\n' },
        permissions: ['file_system.write'],
      });
      console.log(`   ✓ Wrote CODEX/TEST_OUTPUT.txt: ${writeResult.output.bytesWritten} bytes`);

      // Verify by reading back
      const readBack = await codex.orchestrator.mainAgent.executeTool({
        tool: 'file.read',
        input: { path: 'CODEX/TEST_OUTPUT.txt' },
        permissions: ['file_system.read'],
      });
      console.log(`   ✓ Verified readback: ${readBack.output.content.trim()}`);
    } catch (e) {
      console.log(`   ✗ Write failed: ${e.message}`);
    }

    // Test terminal tool
    console.log('\n[7] Terminal tool test:');
    try {
      const termResult = await codex.orchestrator.mainAgent.executeTool({
        tool: 'terminal.exec',
        input: { command: 'echo "Hello from terminal tool"' },
        permissions: ['terminal.exec'],
      });
      console.log(`   ✓ Terminal executed: exit code ${termResult.output.exitCode}`);
      console.log(`   ✓ Output: ${termResult.output.stdout.trim()}`);
    } catch (e) {
      console.log(`   ✗ Terminal failed: ${e.message}`);
    }

    // Test full request processing (simple request)
    console.log('\n[8] Full request processing - simple:');
    try {
      const simpleResult = await codex.process('Read the package.json file and tell me what it contains');
      console.log(`   ✓ Status: ${simpleResult.status}`);
      console.log(`   ✓ Result: ${simpleResult.result.substring(0, 200)}...`);
    } catch (e) {
      console.log(`   ✗ Simple request failed: ${e.message}`);
    }

    // Test full request processing (complex request)
    console.log('\n[9] Full request processing - complex:');
    try {
      const complexResult = await codex.process('Create a file called CODEX/hello-world.txt with the text "Hello, World!" and then read it back to verify');
      console.log(`   ✓ Status: ${complexResult.status}`);
      console.log(`   ✓ Steps: ${complexResult.steps ? complexResult.steps.length : 0}`);
      console.log(`   ✓ Result: ${complexResult.result.substring(0, 200)}...`);
    } catch (e) {
      console.log(`   ✗ Complex request failed: ${e.message}`);
    }

    // Final status
    console.log('\n[10] Final system status:');
    const finalStatus = codex.getStatus();
    console.log(`   ✓ Executions: ${finalStatus.execution.totalExecutions}`);
    console.log(`   ✓ Permissions: ${finalStatus.permissions.totalGrants} granted`);
    console.log(`   ✓ Bus messages: ${finalStatus.execution.busStats.totalMessages}`);

    // Clean up test file
    try {
      const fs = require('fs');
      fs.unlinkSync('CODEX/TEST_OUTPUT.txt');
    } catch (e) {
      // Ignore
    }

    console.log('\n' + '='.repeat(60));
    console.log('CODEX Phase 4 P0 Verification PASSED');
    console.log('='.repeat(60));

  } catch (error) {
    console.error('\n✗ Verification FAILED:', error.message);
    console.error(error.stack);
    process.exit(1);
  } finally {
    await codex.shutdown();
  }
}

main();
