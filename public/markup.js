'use strict';

const kasirClickActions = new Set([
  'addProductToPosCart', 'updateCartItemQty', 'openPosQrisGatewayModal',
  'openEditTransactionModal', 'deleteTransactionRecord', 'openPostSaveReceiptModal',
  'openProductModal', 'deleteProductRecord', 'openVariantModal', 'deleteVariantRecord',
  'openPrivacyModal', 'deletePrivacyRecord', 'openCustomerModal', 'deleteCustomerRecord',
  'openSupplierModal', 'deleteSupplierRecord', 'openSalesModal', 'deleteSalesRecord',
  'openUserAccountModal', 'goToTablePage', 'openExpenseModal', 'deleteExpenseRecord',
  'openPayReceivableModal', 'sendWaReceivableReminder', 'deleteReceivableRecord',
  'toggleManualPayVerify', 'openOfficialWaWebDockedScanner',
  'resumeHeldSale', 'deleteHeldSale'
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
  const raw = String(markup ?? '');
  const trimmed = raw.trim();
  if (!trimmed) return '';

  const cfg = {
    FORBID_TAGS: ['form', 'style', 'iframe', 'math', 'object', 'embed', 'foreignObject'],
    FORBID_ATTR: ['srcset', 'formaction', 'autofocus', 'srcdoc'],
    ADD_TAGS: ['option'],
    SANITIZE_DOM: true
  };

  if (/^<(?:tr|tbody|thead|tfoot)\b/i.test(trimmed)) {
    const useThead = /^<tr\b/i.test(trimmed) && /<th\b/i.test(trimmed);
    const wrapTag = useThead ? 'thead' : 'tbody';
    const doc = DOMPurify.sanitize(
      '<table><' + wrapTag + '>' + raw + '</' + wrapTag + '></table>',
      Object.assign({}, cfg, { RETURN_DOM: true })
    );
    const el = doc && doc.querySelector && doc.querySelector(wrapTag);
    return el ? el.innerHTML : '';
  }

  if (/^<(?:td|th)\b/i.test(trimmed)) {
    const doc = DOMPurify.sanitize(
      '<table><tbody><tr>' + raw + '</tr></tbody></table>',
      Object.assign({}, cfg, { RETURN_DOM: true })
    );
    const tr = doc && doc.querySelector && doc.querySelector('tr');
    return tr ? tr.innerHTML : '';
  }

  if (/^<option\b/i.test(trimmed)) {
    const doc = DOMPurify.sanitize(
      '<select>' + raw + '</select>',
      Object.assign({}, cfg, { RETURN_DOM: true })
    );
    const sel = doc && doc.querySelector && doc.querySelector('select');
    return sel ? sel.innerHTML : '';
  }

  return DOMPurify.sanitize(raw, cfg);
}
