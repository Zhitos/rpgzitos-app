"""Pesos em 8 bits: cada modelo ocupa metade da memória da placa, para caber nas de 8 GB sem transbordar.

Cada linha da matriz guarda a própria escala, e o peso volta ao tamanho normal só na hora da conta. Não pede pacote novo.
"""
import torch
from torch import nn


class Linear8(nn.Linear):
    def __init__(self, camada, dispositivo):
        nn.Module.__init__(self)
        self.in_features, self.out_features = camada.in_features, camada.out_features
        w = camada.weight.data.to(dispositivo)
        escala = (w.float().abs().amax(1, keepdim=True) / 127).clamp_min(1e-12)
        self.register_buffer("w8", (w.float() / escala).round_().to(torch.int8))
        self.register_buffer("escala", escala.to(w.dtype))
        self.bias = None if camada.bias is None else nn.Parameter(camada.bias.data.to(dispositivo), requires_grad=False)

    # quem lê "weight" (a própria conta, o treino, o estilo treinado) recebe o peso inteiro
    @property
    def weight(self):
        return self.w8.to(self.escala.dtype) * self.escala


# pequenas e sensíveis: ficam inteiras, e pesam pouco
INTEIRAS = ("embed", "norm", "modulation", "proj_out", "lm_head")


def aliviar(modelo, dispositivo):
    """Troca as camadas grandes por versões de 8 bits, já na placa: uma de cada vez, para o pico não passar do tamanho final."""
    for caminho, pai in list(modelo.named_modules()):
        for nome, x in list(pai.named_children()):
            if type(x) is nn.Linear and not any(p in f"{caminho}.{nome}" for p in INTEIRAS):
                setattr(pai, nome, Linear8(x, dispositivo))
    return modelo.to(dispositivo)
