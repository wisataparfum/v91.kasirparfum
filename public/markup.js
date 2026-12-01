'use strict';

const kasirClickActions = new Set([
  'addProductToPosCart', 'updateCartItemQty', 'openPosQrisGatewayModal',
  'openEditTransactionModal', 'deleteTransactionRecord', 'openPostSaveReceiptModal',
  'openProductModal', 'deleteProductRecord', 'openVariantModal', 'deleteVariantRecord',
  'openPrivacyModal', 'deletePrivacyRecord', 'openCustomerModal', 'deleteCustomerRecord',
  'openSupplierModal', 'deleteSupplierRecord', 'openSalesModal', 'deleteSalesRecord',
  'openUserAccountModal', 'goToTablePage', 'openExpenseModal', 'deleteExpenseRecord',
  'openPayReceivableModal', 'sendWaReceivableReminder', 'deleteReceivableRecord',
  'toggleManualPayVerify', 'openOfficialWaWebDockedScanner'
]);

const kasirLiteral = String.raw`(?:-?\d+|true|false|'[\p{L}\p{N}_.:/ -]{0,128}'|"[\p{L}\p{N}_.:/ -]{0,128}")`;
const kasirClick = new RegExp('^([A-Za-z]+)\\(\\s*(?:' + kasirLiteral +
  '(?:\\s*,\\s*' + kasirLiteral + ')*)?\\s*\\)$', 'u');

DOMPurify.addHook('uponSanitizeAttribute', (_node, attr) => {
  const handler = attr.attrValue.trim();
  if (attr.attrName === 'onclick') {
    const match = kasirClick.exec(handler);
    attr.forceKeepAttr = Boolean(match && kasirClickActions.has(match[1]));
  } else if (attr.attrName === 'onchange') {
    attr.forceKeepAttr = /^posProductVariantSelection\['[\p{L}\p{N}_.:/ -]{1,128}'\]=this\.value$/u.test(handler) ||
      /^togglePdfColumn\('[\w-]+', this\.checked\)$/.test(handler) ||
      /^changeTablePageSize\('[\w-]+',this\.value,'[A-Za-z]+'\)$/.test(handler);
  } else if (attr.attrName === 'onerror') {
    attr.forceKeepAttr = /^this\.onerror=null;this\.src='data:image\/svg\+xml;utf8,[A-Za-z0-9_.!~*()%:-]+';$/.test(handler);
  }
});

function sanitizeKasirMarkup(markup) {
  return DOMPurify.sanitize(String(markup), {
    FORBID_TAGS: ['form', 'style', 'iframe', 'math', 'object', 'embed', 'foreignObject'],
    FORBID_ATTR: ['srcset', 'formaction', 'autofocus', 'srcdoc'],
    ADD_TAGS: ['option'],
    SANITIZE_DOM: true
  });
}
