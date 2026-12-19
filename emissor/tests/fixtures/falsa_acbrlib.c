/* Biblioteca de mentira com as mesmas assinaturas NFE_* que o emissor espera. Só para testar a ponte FFI. */
#include <stdio.h>
#include <string.h>
#include <stdbool.h>
#include <stdlib.h>

static char ultimo[4096];
static char xml[65536];
static char log_cfg[8192];
static char ultimo_ini[4096];

static int devolve(const char *texto, char *resp, int *tam) {
  int n = (int)strlen(texto);
  int cap = *tam;
  if (n < cap) memcpy(resp, texto, n + 1); else memcpy(resp, texto, cap);
  *tam = n;
  strncpy(ultimo, texto, sizeof(ultimo) - 1);
  return 0;
}
int NFE_Inicializar(const char *a, const char *b) { snprintf(log_cfg + strlen(log_cfg), 200, "init;"); return 0; }
int NFE_Finalizar() { return 0; }
int NFE_Nome(char *resp, int *tam) { return devolve("ACBrLibNFe-Falsa", resp, tam); }
int NFE_ConfigGravarValor(const char *s, const char *c, const char *v) {
  snprintf(log_cfg + strlen(log_cfg), 300, "%s.%s=%s;", s, c, v); return 0; }
int NFE_CarregarXML(const char *x) { if (strstr(x, "INVALIDO")) { strcpy(ultimo, "XML invalido"); return -10; } strncpy(xml, x, sizeof(xml) - 1); return 0; }
int NFE_Assinar() { return 0; }
int NFE_Validar() { return 0; }
int NFE_Enviar(const char *lote, bool imp, bool sinc, bool zip, char *resp, int *tam) {
  char buf[2048];
  const char *p = strstr(xml, "Id=\"NFe");
  char chave[45] = {0};
  if (p) strncpy(chave, p + 7, 44);
  snprintf(buf, sizeof(buf),
    "{\"Envio\":{\"CStat\":103},\"Retorno\":{\"CStat\":104,\"XMotivo\":\"Lote processado\",\"NFe%s\":{\"CStat\":100,\"XMotivo\":\"Autorizado o uso da NF-e\",\"NProt\":\"135260000000001\",\"ChNFe\":\"%s\"}}}",
    chave, chave);
  return devolve(buf, resp, tam);
}
int NFE_Consultar(const char *chave, bool ev, char *resp, int *tam) {
  return devolve("{\"Consulta\":{\"CStat\":217,\"XMotivo\":\"NF-e nao consta na base\"}}", resp, tam); }
int NFE_Cancelar(const char *chave, const char *just, const char *cnpj, int lote, char *resp, int *tam) {
  char buf[512];
  snprintf(buf, sizeof(buf), "{\"Cancelamento\":{\"CStat\":135,\"XMotivo\":\"Evento registrado\",\"NProt\":\"135260000000002\",\"ChNFe\":\"%s\"}}", chave);
  return devolve(buf, resp, tam); }
int NFE_StatusServico(char *resp, int *tam) { return devolve("{\"Status\":{\"CStat\":107,\"XMotivo\":\"Servico em Operacao\"}}", resp, tam); }
int NFE_UltimoRetorno(char *resp, int *tam) { return devolve(ultimo, resp, tam); }
/* extra só para teste: devolve o que foi configurado */
int FALSA_Config(char *resp, int *tam) { return devolve(log_cfg, resp, tam); }
int NFE_LimparLista() { return 0; }
int NFE_LimparListaEventos() { return 0; }
int NFE_CarregarEventoINI(const char *ini) { strncpy(ultimo_ini, ini, sizeof(ultimo_ini) - 1); return 0; }
int NFE_EnviarEvento(int lote, char *resp, int *tam) {
  return devolve("{\"Retorno\":{\"CStat\":128,\"XMotivo\":\"Lote de Evento Processado\"},\"Evento001\":{\"CStat\":135,\"XMotivo\":\"Evento registrado e vinculado a NF-e\",\"NProt\":\"135260000000003\"}}", resp, tam); }
int NFE_Inutilizar(const char *cnpj, const char *just, int ano, int modelo, int serie, int ini, int fim, char *resp, int *tam) {
  return devolve("{\"Inutilizacao\":{\"CStat\":102,\"XMotivo\":\"Inutilizacao de numero homologado\",\"NProt\":\"135260000000004\"}}", resp, tam); }
int NFE_ObterXml(int idx, char *resp, int *tam) { return devolve(xml, resp, tam); }
int NFE_ImprimirPDF() { return 0; }
int FALSA_UltimoIni(char *resp, int *tam) { return devolve(ultimo_ini, resp, tam); }
int NFE_DistribuicaoDFePorUltNSU(int uf, const char *cnpj, const char *ult, char *resp, int *tam) {
  return devolve("{\"Retorno\":{\"CStat\":137,\"XMotivo\":\"Nenhum documento localizado\",\"UltNSU\":0,\"MaxNSU\":0}}", resp, tam); }
