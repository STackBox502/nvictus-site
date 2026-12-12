"""Check the windowed server with no terminal and a disposable port."""
import http.client
import os
from pathlib import Path
import sys
import threading
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import studio


class DesktopServerTest(unittest.TestCase):
    def test_windowed_start_and_restart(self):
        self.addCleanup(os.chdir, os.getcwd())
        with patch.object(sys, 'stderr', None):
            with studio.start_studio(0) as server:
                port = server.server_port
                self.assertEqual(server.server_address[0], '127.0.0.1')
                threading.Thread(target=server.serve_forever, daemon=True).start()
                try:
                    self.assertTrue(studio.running_studio(port))
                    conn = http.client.HTTPConnection('127.0.0.1', port, timeout=4)
                    try:
                        for name in ('index.html', 'engine.js'):
                            conn.request('GET', '/' + name)
                            response = conn.getresponse()
                            self.assertEqual(response.status, 200)
                            self.assertEqual(response.read(), (studio.ROOT / name).read_bytes())
                    finally:
                        conn.close()
                    with self.assertRaises(OSError):
                        studio.start_studio(port)
                finally:
                    server.shutdown()
            with studio.start_studio(port) as reopened:
                self.assertEqual(reopened.server_port, port)


if __name__ == '__main__':
    unittest.main()
