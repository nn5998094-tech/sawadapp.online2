exports.formatDate = (date = new Date()) =>
  new Date(date).toLocaleString('ar-EG-u-nu-latn', {
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'
  });
