/* ==========================================================================
   SEGREDOS DE MULHER — products.js
   Catálogo da loja (categorias, tabelas de medidas e peças).
   Gerado pelo painel administrativo em 22/11/2026 01:57. Edite pelo painel (/admin).
   ========================================================================== */

const CATEGORIES = [
    {
        "key": "vestidos",
        "label": "Vestidos",
        "image": "assets/img/categories/festa.svg"
    },
    {
        "key": "moda-praia",
        "label": "Moda praia",
        "image": "assets/img/categories/moda-praia.svg"
    },
    {
        "key": "sale",
        "label": "Sale",
        "image": "assets/img/categories/sale.svg",
        "special": true
    }
];

const MEDIDAS = {
    "vestidoMidi": {
        "PP": {
            "busto": 80,
            "cintura": 62,
            "quadril": 88,
            "comprimento": 112
        },
        "P": {
            "busto": 84,
            "cintura": 66,
            "quadril": 92,
            "comprimento": 113
        },
        "M": {
            "busto": 88,
            "cintura": 70,
            "quadril": 96,
            "comprimento": 114
        },
        "G": {
            "busto": 94,
            "cintura": 76,
            "quadril": 102,
            "comprimento": 115
        },
        "GG": {
            "busto": 100,
            "cintura": 82,
            "quadril": 108,
            "comprimento": 116
        }
    },
    "blusa": {
        "P": {
            "busto": 88,
            "cintura": 80,
            "quadril": 0,
            "comprimento": 56
        },
        "M": {
            "busto": 92,
            "cintura": 84,
            "quadril": 0,
            "comprimento": 57
        },
        "G": {
            "busto": 98,
            "cintura": 90,
            "quadril": 0,
            "comprimento": 58
        },
        "GG": {
            "busto": 104,
            "cintura": 96,
            "quadril": 0,
            "comprimento": 59
        }
    },
    "cropped": {
        "PP": {
            "busto": 78,
            "cintura": 64,
            "quadril": 0,
            "comprimento": 38
        },
        "P": {
            "busto": 82,
            "cintura": 68,
            "quadril": 0,
            "comprimento": 39
        },
        "M": {
            "busto": 86,
            "cintura": 72,
            "quadril": 0,
            "comprimento": 40
        },
        "G": {
            "busto": 92,
            "cintura": 78,
            "quadril": 0,
            "comprimento": 41
        }
    },
    "calca": {
        "36": {
            "busto": 0,
            "cintura": 66,
            "quadril": 94,
            "comprimento": 104
        },
        "38": {
            "busto": 0,
            "cintura": 70,
            "quadril": 98,
            "comprimento": 105
        },
        "40": {
            "busto": 0,
            "cintura": 74,
            "quadril": 102,
            "comprimento": 106
        },
        "42": {
            "busto": 0,
            "cintura": 78,
            "quadril": 106,
            "comprimento": 107
        },
        "44": {
            "busto": 0,
            "cintura": 82,
            "quadril": 110,
            "comprimento": 108
        }
    },
    "saia": {
        "P": {
            "busto": 0,
            "cintura": 66,
            "quadril": 94,
            "comprimento": 72
        },
        "M": {
            "busto": 0,
            "cintura": 70,
            "quadril": 98,
            "comprimento": 73
        },
        "G": {
            "busto": 0,
            "cintura": 76,
            "quadril": 104,
            "comprimento": 74
        },
        "GG": {
            "busto": 0,
            "cintura": 82,
            "quadril": 110,
            "comprimento": 75
        }
    }
};

const PRODUCTS = [
    {
        "id": "biquini",
        "name": "Biquini",
        "category": "moda-praia",
        "price": 49.9,
        "originalPrice": null,
        "badge": "bestseller",
        "images": [
            {
                "src": "assets/img/uploads/2026/11/biquini-d2a4e6f0-1200.webp",
                "srcset": "assets/img/uploads/2026/11/biquini-d032c9e9-600.webp 600w, assets/img/uploads/2026/11/biquini-d2a4e6f0-1200.webp 1200w"
            }
        ],
        "colors": [
            {
                "name": "Marrom",
                "hex": "#6b4430",
                "images": [
                    {
                        "src": "assets/img/uploads/2026/11/biquini-3f3e346a-1200.webp",
                        "srcset": "assets/img/uploads/2026/11/biquini-155a0cd3-600.webp 600w, assets/img/uploads/2026/11/biquini-3f3e346a-1200.webp 1200w"
                    }
                ]
            },
            {
                "name": "Pink",
                "hex": "#f22e70",
                "images": [
                    {
                        "src": "assets/img/uploads/2026/11/biquini-44bbdc8f-1200.webp",
                        "srcset": "assets/img/uploads/2026/11/biquini-de0cdea8-600.webp 600w, assets/img/uploads/2026/11/biquini-44bbdc8f-1200.webp 1200w"
                    }
                ]
            }
        ],
        "sizes": [
            "Único"
        ],
        "unavailableSizes": [],
        "description": "",
        "details": [],
        "measures": null,
        "measuresPreset": null,
        "tags": [],
        "completeLook": [],
        "featured": false,
        "bestseller": true,
        "createdAt": "2026-11-19"
    },
    {
        "id": "vestido-3",
        "name": "Vestido",
        "category": "vestidos",
        "price": 139.99,
        "originalPrice": null,
        "badge": "new",
        "images": [
            {
                "src": "assets/img/uploads/2026/11/peca-d7fd39ce-1200.webp",
                "srcset": "assets/img/uploads/2026/11/peca-231db3a0-600.webp 600w, assets/img/uploads/2026/11/peca-d7fd39ce-1200.webp 1200w"
            }
        ],
        "colors": [
            {
                "name": "Preto",
                "hex": "#1c1a19",
                "images": [
                    {
                        "src": "assets/img/uploads/2026/11/vestido-d0880162-1200.webp",
                        "srcset": "assets/img/uploads/2026/11/vestido-f05b2333-600.webp 600w, assets/img/uploads/2026/11/vestido-d0880162-1200.webp 1200w"
                    }
                ]
            }
        ],
        "sizes": [
            "Único"
        ],
        "unavailableSizes": [],
        "description": "",
        "details": [],
        "measures": null,
        "measuresPreset": null,
        "tags": [],
        "completeLook": [],
        "featured": false,
        "bestseller": true,
        "createdAt": "2026-11-19"
    },
    {
        "id": "vestido-2",
        "name": "Vestido Patricia",
        "category": "vestidos",
        "price": 139.99,
        "originalPrice": null,
        "badge": "new",
        "images": [
            {
                "src": "assets/img/uploads/2026/11/peca-10f2a86d-1200.webp",
                "srcset": "assets/img/uploads/2026/11/peca-4f20993e-600.webp 600w, assets/img/uploads/2026/11/peca-10f2a86d-1200.webp 1200w"
            },
            {
                "src": "assets/img/uploads/2026/11/vestido-2315e578-1200.webp",
                "srcset": "assets/img/uploads/2026/11/vestido-1e503ef6-600.webp 600w, assets/img/uploads/2026/11/vestido-2315e578-1200.webp 1200w"
            }
        ],
        "colors": [
            {
                "name": "Vermelho",
                "hex": "#c62828",
                "images": [
                    {
                        "src": "assets/img/uploads/2026/11/vestido-33472152-1200.webp",
                        "srcset": "assets/img/uploads/2026/11/vestido-07d0f296-600.webp 600w, assets/img/uploads/2026/11/vestido-33472152-1200.webp 1200w"
                    },
                    {
                        "src": "assets/img/uploads/2026/11/vestido-7d696f17-1200.webp",
                        "srcset": "assets/img/uploads/2026/11/vestido-14d8345d-600.webp 600w, assets/img/uploads/2026/11/vestido-7d696f17-1200.webp 1200w"
                    }
                ]
            }
        ],
        "sizes": [
            "Único"
        ],
        "unavailableSizes": [],
        "description": "",
        "details": [],
        "measures": null,
        "measuresPreset": null,
        "tags": [],
        "completeLook": [],
        "featured": false,
        "bestseller": true,
        "createdAt": "2026-11-19"
    },
    {
        "id": "vestido",
        "name": "Vestido Thaissa",
        "category": "vestidos",
        "price": 129.99,
        "originalPrice": null,
        "badge": "new",
        "images": [
            {
                "src": "assets/img/uploads/2026/11/peca-ef926799-1200.webp",
                "srcset": "assets/img/uploads/2026/11/peca-f4e0ee91-600.webp 600w, assets/img/uploads/2026/11/peca-ef926799-1200.webp 1200w"
            },
            {
                "src": "assets/img/uploads/2026/11/peca-5b39839a-1200.webp",
                "srcset": "assets/img/uploads/2026/11/peca-8550a038-600.webp 600w, assets/img/uploads/2026/11/peca-5b39839a-1200.webp 1200w"
            }
        ],
        "colors": [
            {
                "name": "Vinho",
                "hex": "#6d1f2f",
                "images": [
                    {
                        "src": "assets/img/uploads/2026/11/vestido-b5972db9-1200.webp",
                        "srcset": "assets/img/uploads/2026/11/vestido-4405fe49-600.webp 600w, assets/img/uploads/2026/11/vestido-b5972db9-1200.webp 1200w"
                    },
                    {
                        "src": "assets/img/uploads/2026/11/vestido-418d97be-1200.webp",
                        "srcset": "assets/img/uploads/2026/11/vestido-78c43ff1-600.webp 600w, assets/img/uploads/2026/11/vestido-418d97be-1200.webp 1200w"
                    }
                ]
            }
        ],
        "sizes": [
            "Único"
        ],
        "unavailableSizes": [],
        "description": "",
        "details": [],
        "measures": null,
        "measuresPreset": null,
        "tags": [],
        "completeLook": [],
        "featured": true,
        "bestseller": true,
        "createdAt": "2026-11-19"
    }
];

/* Peças que usam uma tabela de medidas compartilhada */
PRODUCTS.forEach(function (p) { if (p.measuresPreset && MEDIDAS[p.measuresPreset]) p.measures = MEDIDAS[p.measuresPreset]; });
