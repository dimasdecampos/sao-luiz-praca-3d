# Servidor de teste: python servidor.py  (no computador: http://localhost:8123)
# Sem cache, para o celular sempre pegar a versão mais nova.
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from pathlib import Path


class SemCache(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript'}

    def send_head(self):
        if any(parte.startswith('.') for parte in self.path.split('/')):  # não entrega .git
            self.send_error(404)
            return None
        return super().send_head()

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


ThreadingHTTPServer.request_queue_size = 128  # o jogo pede dezenas de arquivos de uma vez; o padrão (5) recusava alguns
ThreadingHTTPServer(('0.0.0.0', 8123), partial(SemCache, directory=Path(__file__).parent)).serve_forever()
