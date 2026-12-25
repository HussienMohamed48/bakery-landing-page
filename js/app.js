/* مخبز حنين — منطق الواجهة: عرض المنتجات، التصفية، النافذة، السلة، والتحقق من النموذج */
(function () {
  "use strict";

  var products = window.BAKERY_PRODUCTS || [];
  var cart = []; // {id, qty}
  var activeFilter = "all";
  var lastFocused = null;
  var currentProductId = null;

  var AR_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

  function toArabicDigits(value) {
    return String(value).replace(/[0-9]/g, function (d) {
      return AR_DIGITS[Number(d)];
    });
  }

  function formatPrice(value) {
    return toArabicDigits(value) + " ج.م";
  }

  var grid = document.getElementById("productGrid");
  var resultsLine = document.getElementById("resultsLine");
  var cartCount = document.getElementById("cartCount");
  var cartToggle = document.getElementById("cartToggle");
  var summaryItems = document.getElementById("summaryItems");
  var subtotalEl = document.getElementById("subtotal");
  var deliveryEl = document.getElementById("delivery");
  var totalEl = document.getElementById("total");
  var modal = document.getElementById("productModal");
  var form = document.getElementById("orderForm");
  var formStatus = document.getElementById("formStatus");

  var DELIVERY_FEE = 30;
  var FREE_DELIVERY_FROM = 300;

  /* ---------- عرض المنتجات ---------- */
  function visibleProducts() {
    if (activeFilter === "all") return products;
    if (activeFilter === "featured") return products.filter(function (p) { return p.featured; });
    return products.filter(function (p) { return p.category === activeFilter; });
  }

  function productCard(product) {
    var card = document.createElement("article");
    card.className = "product-card";
    card.setAttribute("data-id", product.id);

    card.innerHTML =
      '<div class="product-media">' +
        (product.featured ? '<span class="badge">مميز</span>' : "") +
        '<img src="' + product.img + '" alt="' + product.name + '" width="760" height="570" loading="lazy" decoding="async" />' +
      "</div>" +
      '<div class="product-body">' +
        "<h3>" + product.name + "</h3>" +
        "<p>" + product.short + "</p>" +
        '<div class="product-foot">' +
          '<span class="product-price">' + formatPrice(product.price) + "</span>" +
          '<button class="add-btn" type="button" data-add="' + product.id + '">أضف للسلة</button>' +
        "</div>" +
        '<button class="card-details" type="button" data-details="' + product.id + '">التفاصيل والمكونات</button>' +
      "</div>";

    return card;
  }

  function renderProducts() {
    var list = visibleProducts();
    grid.innerHTML = "";

    if (!list.length) {
      resultsLine.textContent = "لا توجد منتجات في هذا القسم حاليًا.";
      return;
    }

    var frag = document.createDocumentFragment();
    list.forEach(function (product) { frag.appendChild(productCard(product)); });
    grid.appendChild(frag);

    // دخول هادئ ومتتابع لبطاقات المنتجات
    var cards = Array.prototype.slice.call(grid.children);
    cards.forEach(function (card, index) {
      card.classList.add("reveal");
      card.style.transitionDelay = Math.min(index * 45, 320) + "ms";
    });
    window.requestAnimationFrame(function () {
      cards.forEach(function (card) { card.classList.add("is-in"); });
    });

    resultsLine.textContent = "عدد المنتجات المعروضة: " + toArabicDigits(list.length);
  }

  /* ---------- التصفية ---------- */
  document.querySelectorAll(".filter").forEach(function (button) {
    button.addEventListener("click", function () {
      document.querySelectorAll(".filter").forEach(function (b) {
        b.classList.remove("is-active");
        b.setAttribute("aria-pressed", "false");
      });
      button.classList.add("is-active");
      button.setAttribute("aria-pressed", "true");
      activeFilter = button.getAttribute("data-filter");
      renderProducts();
    });
  });

  /* ---------- السلة ---------- */
  function findProduct(id) {
    return products.filter(function (p) { return p.id === id; })[0];
  }

  function addToCart(id, qty) {
    var line = cart.filter(function (l) { return l.id === id; })[0];
    if (line) {
      line.qty += qty || 1;
    } else {
      cart.push({ id: id, qty: qty || 1 });
    }
    renderCart();
    showToast("تمت إضافة «" + findProduct(id).name + "» إلى السلة");
  }

  function changeQty(id, delta) {
    cart = cart.map(function (line) {
      if (line.id === id) line.qty += delta;
      return line;
    }).filter(function (line) { return line.qty > 0; });
    renderCart();
  }

  function removeLine(id) {
    cart = cart.filter(function (line) { return line.id !== id; });
    renderCart();
  }

  function cartTotals() {
    var subtotal = cart.reduce(function (sum, line) {
      var product = findProduct(line.id);
      return sum + (product ? product.price * line.qty : 0);
    }, 0);

    var delivery = subtotal === 0 || subtotal >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE;
    return { subtotal: subtotal, delivery: delivery, total: subtotal + delivery };
  }

  function renderCart() {
    var count = cart.reduce(function (n, line) { return n + line.qty; }, 0);
    cartCount.textContent = toArabicDigits(count);

    summaryItems.innerHTML = "";

    if (!cart.length) {
      var empty = document.createElement("p");
      empty.className = "summary-empty";
      empty.textContent = "السلة فاضية. اختار منتج من القائمة وابدأ.";
      summaryItems.appendChild(empty);
    } else {
      cart.forEach(function (line) {
        var product = findProduct(line.id);
        if (!product) return;

        var li = document.createElement("li");
        li.innerHTML =
          '<span class="si-name">' + product.name +
            '<br><span class="si-qty">' + formatPrice(product.price) + " × " + toArabicDigits(line.qty) + "</span>" +
          "</span>" +
          '<span class="qty-controls">' +
            '<button type="button" data-minus="' + product.id + '" aria-label="تقليل الكمية">−</button>' +
            "<span>" + toArabicDigits(line.qty) + "</span>" +
            '<button type="button" data-plus="' + product.id + '" aria-label="زيادة الكمية">+</button>' +
          "</span>" +
          '<span class="product-price">' + formatPrice(product.price * line.qty) + "</span>" +
          '<button class="remove-item" type="button" data-remove="' + product.id + '">حذف</button>';
        summaryItems.appendChild(li);
      });
    }

    var totals = cartTotals();
    subtotalEl.textContent = formatPrice(totals.subtotal);
    deliveryEl.textContent = totals.delivery === 0 ? "مجاني" : formatPrice(totals.delivery);
    totalEl.textContent = formatPrice(totals.total);
  }

  /* ---------- النافذة المنبثقة ---------- */
  function openModal(id) {
    var product = findProduct(id);
    if (!product) return;

    currentProductId = id;
    lastFocused = document.activeElement;

    var modalImg = document.getElementById("modalImg");
    modalImg.src = product.img;
    modalImg.alt = product.name;
    document.getElementById("modalTitle").textContent = product.name;
    document.getElementById("modalDesc").textContent = product.desc;
    document.getElementById("modalPrice").textContent = formatPrice(product.price);

    var meta = document.getElementById("modalMeta");
    meta.innerHTML = "";
    product.tags.forEach(function (tag) {
      var li = document.createElement("li");
      li.textContent = tag;
      meta.appendChild(li);
    });

    modal.hidden = false;
    document.body.classList.add("modal-open");
    // إعادة تشغيل حركة الفتح
    modal.classList.remove("is-open");
    void modal.offsetWidth;
    modal.classList.add("is-open");
    document.getElementById("modalAdd").focus();
  }

  function closeModal() {
    modal.classList.remove("is-open");
    modal.classList.add("is-closing");
    var finish = function () {
      modal.classList.remove("is-closing");
      modal.hidden = true;
      document.body.classList.remove("modal-open");
      currentProductId = null;
      if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
    };
    if (prefersReducedMotion()) finish();
    else setTimeout(finish, 190);
  }

  /* ---------- تنبيه صغير ---------- */
  var toastTimer = null;
  function showToast(message) {
    var existing = document.querySelector(".toast");
    if (existing) existing.remove();
    clearTimeout(toastTimer);

    var toast = document.createElement("div");
    toast.className = "toast";
    toast.setAttribute("role", "status");
    toast.textContent = message;
    document.body.appendChild(toast);

    toastTimer = setTimeout(function () { toast.remove(); }, 2200);
  }

  /* ---------- التحقق من النموذج ---------- */
  var rules = {
    name: function (value) {
      if (!value.trim()) return "اكتب الاسم بالكامل.";
      if (value.trim().length < 3) return "الاسم قصير جدًا، اكتب ثلاثة أحرف على الأقل.";
      if (!/^[\u0600-\u06FFa-zA-Z\s.'-]+$/.test(value.trim())) return "الاسم يقبل حروفًا عربية أو إنجليزية ومسافات فقط.";
      return "";
    },
    phone: function (value) {
      var digits = value.replace(/[\s-]/g, "").replace(/[٠-٩]/g, function (d) {
        return String(AR_DIGITS.indexOf(d));
      });
      if (!digits) return "اكتب رقم الموبايل.";
      if (!/^01[0125][0-9]{8}$/.test(digits)) return "رقم غير صحيح. لازم يبدأ بـ 010 أو 011 أو 012 أو 015 ويكون ١١ رقمًا.";
      return "";
    },
    address: function (value) {
      if (!value.trim()) return "اكتب العنوان.";
      if (value.trim().length < 10) return "العنوان مختصر. اكتب الحي والشارع ورقم العمارة.";
      return "";
    }
  };

  function setFieldError(name, message) {
    var input = form.elements[name];
    var field = input.closest(".field");
    var errorBox = form.querySelector('[data-error-for="' + name + '"]');

    if (message) {
      field.classList.add("has-error");
      input.setAttribute("aria-invalid", "true");
      if (errorBox) errorBox.textContent = message;
    } else {
      field.classList.remove("has-error");
      input.removeAttribute("aria-invalid");
      if (errorBox) errorBox.textContent = "";
    }
  }

  function validateField(name) {
    var rule = rules[name];
    if (!rule) return true;
    var message = rule(form.elements[name].value);
    setFieldError(name, message);
    return !message;
  }

  /* ---------- الأحداث ---------- */
  grid.addEventListener("click", function (event) {
    var addButton = event.target.closest("[data-add]");
    if (addButton) {
      addToCart(addButton.getAttribute("data-add"), 1);
      return;
    }
    var detailsButton = event.target.closest("[data-details]");
    if (detailsButton) {
      openModal(detailsButton.getAttribute("data-details"));
    }
  });

  summaryItems.addEventListener("click", function (event) {
    var plus = event.target.closest("[data-plus]");
    if (plus) return changeQty(plus.getAttribute("data-plus"), 1);

    var minus = event.target.closest("[data-minus]");
    if (minus) return changeQty(minus.getAttribute("data-minus"), -1);

    var remove = event.target.closest("[data-remove]");
    if (remove) return removeLine(remove.getAttribute("data-remove"));
  });

  cartToggle.addEventListener("click", function () {
    document.getElementById("order").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  modal.addEventListener("click", function (event) {
    if (event.target.closest("[data-close-modal]")) closeModal();
  });

  document.getElementById("modalAdd").addEventListener("click", function () {
    if (currentProductId) addToCart(currentProductId, 1);
    closeModal();
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && !modal.hidden) closeModal();
  });

  ["name", "phone", "address"].forEach(function (name) {
    form.elements[name].addEventListener("blur", function () { validateField(name); });
    form.elements[name].addEventListener("input", function () {
      if (form.elements[name].closest(".field").classList.contains("has-error")) {
        validateField(name);
      }
    });
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    formStatus.textContent = "";
    formStatus.classList.remove("ok");

    var valid = ["name", "phone", "address"].map(validateField).every(Boolean);

    if (!valid) {
      formStatus.textContent = "راجع الحقول المعلّمة بالأحمر قبل تأكيد الطلب.";
      var firstError = form.querySelector(".has-error input, .has-error textarea");
      if (firstError) firstError.focus();
      return;
    }

    if (!cart.length) {
      formStatus.textContent = "السلة فاضية. أضف منتجًا واحدًا على الأقل قبل تأكيد الطلب.";
      return;
    }

    var totals = cartTotals();
    formStatus.classList.add("ok");
    formStatus.textContent =
      "تم استلام طلبك يا " + form.elements.name.value.trim() +
      ". الإجمالي " + formatPrice(totals.total) +
      "، وهنكلمك على " + form.elements.phone.value.trim() + " لتأكيد وقت التوصيل.";

    form.reset();
    cart = [];
    renderCart();
  });

  /* ---------- حركة الظهور والانزلاق ---------- */
  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function initReveal() {
    var items = document.querySelectorAll(".reveal");
    if (!items.length) return;

    if (!("IntersectionObserver" in window) || prefersReducedMotion()) {
      items.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

    items.forEach(function (el) { observer.observe(el); });
  }

  function initParallax() {
    var art = document.querySelector("[data-parallax]");
    if (!art || prefersReducedMotion()) return;

    var ticking = false;
    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        var offset = Math.min(window.scrollY, 600) * 0.08;
        art.style.transform = "translate3d(0," + (-offset).toFixed(1) + "px,0)";
        ticking = false;
      });
    }, { passive: true });
  }

  /* ---------- البداية ---------- */
  renderProducts();
  renderCart();
  initReveal();
  initParallax();
})();
