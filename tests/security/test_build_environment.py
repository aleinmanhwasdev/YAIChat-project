import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location('android_cloud', Path(__file__).resolve().parents[2]/'scripts/android_cloud.py')
android_cloud = importlib.util.module_from_spec(spec)
spec.loader.exec_module(android_cloud)

class BuildEnvironmentTests(unittest.TestCase):
    def test_personal_credentials_do_not_reach_child_build_environment(self):
        source = {'PATH': '/fixture/bin', 'GEMINI_API_KEY': 'fake', 'OPENAI_API_KEY': 'fake',
                  'XAI_API_KEY': 'fake', 'GROK_API_KEY': 'fake', 'ANTHROPIC_API_KEY': 'fake', 'GOOGLE_API_KEY': 'fake', 'GH_TOKEN': 'fake',
                  'AWS_SECRET_ACCESS_KEY': 'fake', 'GOOGLE_APPLICATION_CREDENTIALS': '/fixture/private',
                  'GENSHIN_SIGNING_PASSWORD': 'fake'}
        self.assertEqual(android_cloud.build_process_environment(source), {'PATH': '/fixture/bin'})
        self.assertIn('GEMINI_API_KEY', source)  # The parent environment is not mutated.

    def test_network_trust_and_platform_guards_are_preserved(self):
        source = {'HTTPS_PROXY': 'http://fixture.invalid:8080', 'HTTP_PROXY': 'http://fixture.invalid:8080',
                  'NO_PROXY': 'localhost,127.0.0.1', 'NODE_EXTRA_CA_CERTS': '/fixture/ca.pem',
                  'CODEX_PROXY_CERT': '/fixture/ca.pem', 'CODEX_SANDBOX_NETWORK_DISABLED': '0',
                  'HOME': '/fixture/home', 'PATH': '/fixture/bin'}
        self.assertEqual(android_cloud.build_process_environment(source), source)

if __name__ == '__main__':
    unittest.main()
