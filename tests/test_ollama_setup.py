import unittest
from unittest.mock import patch

from web import server


CONFIG = {
    'ollama_min_version': '0.31.0',
    'defaults': {'model': 'gemma4:12b-it-qat'},
    'tasks': {'translation': {}, 'grammar': {'request': {'model': 'custom'}}},
}


class OllamaSetupTest(unittest.TestCase):
    def test_distinguishes_stopped_service_from_missing_cli(self):
        with patch.object(server, 'ollama_json', side_effect=ConnectionRefusedError):
            with patch.object(server.shutil, 'which', return_value=None):
                status = server.check_ollama(CONFIG)
                self.assertEqual(status['state'], 'unavailable')
                self.assertEqual(set(status['commands']), {'Windows', 'Linux', 'macOS'})
                self.assertIn('ollama pull gemma4:12b-it-qat', status['model_commands'].values())
            with patch.object(server.shutil, 'which', return_value='/bin/ollama'):
                status = server.check_ollama(CONFIG)
                self.assertEqual(status['state'], 'stopped')
                self.assertIn('ollama serve', status['commands'].values())

    def test_reports_old_api_without_fetching_models(self):
        with patch.object(server, 'ollama_json', return_value={'version': '0.9.10'}) as api:
            status = server.check_ollama(CONFIG)
        self.assertEqual(status['state'], 'outdated')
        api.assert_called_once_with('/api/version')

    def test_reports_missing_overrides_and_accepts_implicit_latest(self):
        version = {'version': '0.40.18'}
        models = {'models': [{'name': 'gemma4:12b-it-qat'}]}
        with patch.object(server, 'ollama_json', side_effect=[version, models]):
            status = server.check_ollama(CONFIG)
        self.assertEqual(status['state'], 'missing_models')
        self.assertEqual(status['model_commands'], {'custom': 'ollama pull custom'})
        models['models'].append({'name': 'custom:latest'})
        with patch.object(server, 'ollama_json', side_effect=[version, models]):
            self.assertEqual(server.check_ollama(CONFIG)['state'], 'ready')
