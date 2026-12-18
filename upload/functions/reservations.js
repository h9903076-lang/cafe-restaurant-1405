// دریافت لیست همه رزروها (برای پنل مدیریت)
export async function onRequestGet({ env }) {
  try {
    const { results } = await env.DB.prepare(
      "SELECT * FROM reservations ORDER BY reservation_date DESC, reservation_time DESC"
    ).all();

    return new Response(JSON.stringify({ success: true, data: results }), {
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ success: false, error: err.message }), {
      status: 500,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }
}

// ثبت یک رزرو جدید در دیتابیس واقعی
export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const { customer_name, phone, guest_count, reservation_date, reservation_time, notes } = body;

    // بررسی پر بودن فیلدهای ضروری
    if (!customer_name || !phone || !guest_count || !reservation_date || !reservation_time) {
      return new Response(
        JSON.stringify({ success: false, error: "لطفاً تمام فیلدهای ضروری را پر کنید." }),
        { status: 400, headers: { "Content-Type": "application/json; charset=utf-8" } }
      );
    }

    // جلوگیری از ثبت رزرو تکراری برای یک شماره در همان تاریخ و ساعت
    const existing = await env.DB.prepare(
      "SELECT id FROM reservations WHERE phone = ? AND reservation_date = ? AND reservation_time = ?"
    )
      .bind(phone, reservation_date, reservation_time)
      .first();

    if (existing) {
      return new Response(
        JSON.stringify({ success: false, error: "شما قبلاً برای این تاریخ و ساعت رزرو ثبت کرده‌اید." }),
        { status: 409, headers: { "Content-Type": "application/json; charset=utf-8" } }
      );
    }

    // ذخیره در دیتابیس D1
    await env.DB.prepare(
      `INSERT INTO reservations (customer_name, phone, guest_count, reservation_date, reservation_time, notes)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
      .bind(customer_name, phone, Number(guest_count), reservation_date, reservation_time, notes || "")
      .run();

    return new Response(
      JSON.stringify({ success: true, message: "رزرو شما با موفقیت ثبت شد!" }),
      { status: 201, headers: { "Content-Type": "application/json; charset=utf-8" } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ success: false, error: err.message }), {
      status: 500,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }
}