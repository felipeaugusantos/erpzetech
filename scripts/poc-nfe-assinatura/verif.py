import base64, hashlib
from lxml import etree
ns={'n':'http://www.portalfiscal.inf.br/nfe','d':'http://www.w3.org/2000/09/xmldsig#'}
doc=etree.parse('nfe-assinada.xml')
def sub(el):  # subárvore isolada: herda só o xmlns padrão, igual ao c14n de subconjunto
    return etree.fromstring(etree.tostring(el))
c=etree.tostring(sub(doc.find('.//n:infNFe',ns)),method='c14n')
print('digest confere:',base64.b64encode(hashlib.sha1(c).digest()).decode()==doc.find('.//d:DigestValue',ns).text)
csi=etree.tostring(sub(doc.find('.//d:SignedInfo',ns)),method='c14n')
print('SignedInfo igual ao assinado:',csi==open('signedinfo.c14n','rb').read())
open('si_lxml.c14n','wb').write(csi)
open('sv.bin','wb').write(base64.b64decode(doc.find('.//d:SignatureValue',ns).text))
