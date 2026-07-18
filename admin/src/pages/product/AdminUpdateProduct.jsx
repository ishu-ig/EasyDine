import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import ReactQuill from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";
import formValidator from "../../FormValidators/formValidator";
import imageValidator from "../../FormValidators/imageValidator";
import { updateProduct, getProduct } from "../../Redux/ActionCreators/ProductActionCreators";
import { getMaincategory } from "../../Redux/ActionCreators/MaincategoryActionCreators";
import { getSubcategory } from "../../Redux/ActionCreators/SubcategoryActionCreators";
import { getResturent } from "../../Redux/ActionCreators/ResturentActionCreators";

const checklist = [
  {
    dot: "bg-success",
    title: "Review details",
    body: "Confirm name, category, restaurant, and pricing are correct.",
  },
  {
    dot: "bg-primary",
    title: "Check availability",
    body: "Update the availability status to keep the menu accurate.",
  },
  {
    dot: "bg-warning",
    title: "Update image",
    body: "Replace the dish photo with a fresh one if needed.",
  },
];

const DEFAULT_VARIANTS = [
  { name: "Half", price: "", available: true },
  { name: "Full", price: "", available: true },
];

// Merge a product's saved variants with the Half/Full template, so any
// variant missing from the saved product (e.g. dish only ever had "Full")
// still shows up as an editable, unavailable-by-default row.
function mergeVariants(savedVariants) {
  const saved = Array.isArray(savedVariants) ? savedVariants : [];
  return DEFAULT_VARIANTS.map((template) => {
    const match = saved.find((v) => v.name === template.name);
    return match
      ? { name: match.name, price: String(match.price ?? ""), available: !!match.available }
      : { ...template };
  });
}

export default function AdminUpdateProduct() {
  const { _id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [data, setData] = useState({
    name: "",
    maincategory: "",
    subcategory: "",
    resturent: "",
    variants: DEFAULT_VARIANTS,
    discount: 0,
    description: "",
    pic: null, // new file chosen by user (File object or null)
    availability: true,
    active: true,
  });

  const [existingPic, setExistingPic] = useState(""); // current saved pic path

  const [error, setError] = useState({
    name: "",
    maincategory: "",
    subcategory: "",
    resturent: "",
    variants: "",
    pic: "",
  });

  const [show, setShow] = useState(false);

  const ProductStateData      = useSelector((state) => state.ProductStateData);
  const MaincategoryStateData = useSelector((state) => state.MaincategoryStateData);
  const SubcategoryStateData  = useSelector((state) => state.SubcategoryStateData);
  const ResturentStateData    = useSelector((state) => state.ResturentStateData);

  useEffect(() => { dispatch(getMaincategory()); }, [MaincategoryStateData.length]);
  useEffect(() => { dispatch(getSubcategory()); }, [SubcategoryStateData.length]);
  useEffect(() => { dispatch(getResturent()); }, [ResturentStateData.length]);

  useEffect(() => {
    dispatch(getProduct());
    if (ProductStateData.length) {
      const item = ProductStateData.find((x) => x._id === _id);
      if (item) {
        setData({
          name:         item.name ?? "",
          maincategory: typeof item.maincategory === "object" ? item.maincategory._id : item.maincategory ?? "",
          subcategory:  typeof item.subcategory  === "object" ? item.subcategory._id  : item.subcategory  ?? "",
          resturent:    typeof item.resturent    === "object" ? item.resturent._id    : item.resturent    ?? "",
          variants:     mergeVariants(item.variants),
          discount:     item.discount ?? 0,
          description:  item.description ?? "",
          pic:          null,
          availability: item.availability ?? true,
          active:       item.active ?? true,
        });
        setExistingPic(item.pic ?? "");
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ProductStateData.length, _id]);

  function getInputData(e) {
    const name  = e.target.name;
    const value = e.target.files ? e.target.files[0] : e.target.value;

    if (name === "maincategory" || name === "subcategory" || name === "resturent") {
      const label =
        name === "maincategory" ? "Main Category" : name === "subcategory" ? "Sub Category" : "Restaurant";
      setError((old) => ({ ...old, [name]: value ? "" : `Select a ${label}` }));
    } else if (name !== "active" && name !== "availability") {
      setError((old) => ({
        ...old,
        [name]: e.target.files ? imageValidator(e) : formValidator(e),
      }));
    }

    setData((old) => ({
      ...old,
      [name]:
        name === "active" || name === "availability"
          ? value === "1"
          : value,
      // Subcategories are scoped to a single main category, so switching the
      // main category invalidates whatever subcategory was previously picked.
      ...(name === "maincategory" ? { subcategory: "" } : {}),
    }));
  }

  function getVariantData(index, field, value) {
    setData((old) => {
      const variants = old.variants.map((v, i) =>
        i === index ? { ...v, [field]: value } : v
      );

      // Re-validate off this same freshly computed array (avoids a stale
      // one-keystroke-behind snapshot of data.variants).
      const hasValidVariant = variants.some(
        (v) => v.available && parseFloat(v.price) > 0
      );
      setError((oldError) => ({
        ...oldError,
        variants: hasValidVariant ? "" : "At Least One Variant Price Is Mandatory",
      }));

      return { ...old, variants };
    });
  }

  function postSubmit(e) {
    e.preventDefault();
    const errorItem = Object.values(error).find((x) => x !== "");
    if (errorItem) {
      setShow(true);
      return;
    }

    // Only send variants that are marked available and have a valid price.
    // finalPrice is computed server-side (pre-save hook) from price + discount,
    // so it's intentionally not sent here.
    const cleanedVariants = data.variants
      .filter((v) => v.available && parseFloat(v.price) > 0)
      .map((v) => ({
        name: v.name,
        price: parseFloat(v.price),
        available: true,
      }));

    const formData = new FormData();
    formData.append("_id",          data._id ?? _id);
    formData.append("name",         data.name);
    formData.append("maincategory", data.maincategory);
    formData.append("subcategory",  data.subcategory);
    formData.append("resturent",    data.resturent);
    formData.append("variants",     JSON.stringify(cleanedVariants));
    formData.append("discount",     data.discount || 0);
    formData.append("description",  data.description);
    formData.append("availability", data.availability);
    formData.append("active",       data.active);
    // Keep existing pic path so backend knows what's already stored
    formData.append("existingPic",  existingPic);
    // Only append new file if the user selected one
    if (data.pic) formData.append("pic", data.pic);

    dispatch(updateProduct(formData));
    navigate("/product");
  }

  const previewSrc = data.pic ? URL.createObjectURL(data.pic) : existingPic;

  return (
    <main className="dashboard-content">
      <div className="container-fluid px-3 px-lg-4 py-4">
        <div className="page-heading">
          <div className="page-heading-copy">
            <span className="page-icon">
              <i className="bi bi-pencil-square" aria-hidden="true"></i>
            </span>
            <div>
              <p className="eyebrow mb-1">Management</p>
              <h1 className="h3 mb-1">Update Dish</h1>
              <p className="text-muted mb-0">
                Edit category, restaurant, pricing, image, and status.
              </p>
            </div>
          </div>
          <div className="heading-actions">
            <Link className="btn btn-outline-secondary btn-sm" to="/product">
              <i className="bi bi-arrow-left" aria-hidden="true"></i> Back to Products
            </Link>
          </div>
        </div>

        {show && (
          <div className="alert alert-danger alert-dismissible" role="alert">
            {Object.values(error).find((x) => x !== "")}
            <button type="button" className="btn-close" onClick={() => setShow(false)} aria-label="Close" />
          </div>
        )}

        <section className="row g-3">
          <div className="col-12 col-xl-8">
            <div className="panel">
              <div className="panel-header">
                <div>
                  <h2 className="h5 mb-1 section-title">
                    <i className="bi bi-pencil-square" aria-hidden="true"></i>
                    <span>Dish Information</span>
                  </h2>
                  <p className="text-muted mb-0">Update the details for this dish.</p>
                </div>
              </div>

              <div className="row g-3">

                {/* Name */}
                <div className="col-12">
                  <label className="form-label" htmlFor="name">Name</label>
                  <input
                    className={`form-control ${show && error.name ? "is-invalid" : ""}`}
                    id="name" type="text" name="name"
                    value={data.name} onChange={getInputData}
                    placeholder="Enter Dish Name"
                  />
                  {show && error.name && <div className="text-danger small mt-1">{error.name}</div>}
                </div>

                {/* Main Category */}
                <div className="col-md-4">
                  <label className="form-label" htmlFor="maincategory">Main Category</label>
                  <select
                    className={`form-select ${show && error.maincategory ? "is-invalid" : ""}`}
                    id="maincategory" name="maincategory"
                    value={data.maincategory} onChange={getInputData}
                  >
                    <option value="" disabled>Select Main Category</option>
                    {MaincategoryStateData?.filter((x) => x.active).map((item) => (
                      <option key={item._id} value={item._id}>{item.name}</option>
                    ))}
                  </select>
                  {show && error.maincategory && (
                    <div className="text-danger small mt-1">{error.maincategory}</div>
                  )}
                </div>

                {/* Sub Category — scoped to the selected main category */}
                <div className="col-md-4">
                  <label className="form-label" htmlFor="subcategory">Sub Category</label>
                  <select
                    className={`form-select ${show && error.subcategory ? "is-invalid" : ""}`}
                    id="subcategory" name="subcategory"
                    value={data.subcategory} onChange={getInputData}
                    disabled={!data.maincategory}
                  >
                    <option value="" disabled>
                      {data.maincategory ? "Select Sub Category" : "Select a main category first"}
                    </option>
                    {SubcategoryStateData
                      ?.filter(
                        (x) =>
                          x.active &&
                          (x.maincategory?._id ?? x.maincategory) === data.maincategory
                      )
                      .map((item) => (
                        <option key={item._id} value={item._id}>{item.name}</option>
                      ))}
                  </select>
                  {show && error.subcategory && (
                    <div className="text-danger small mt-1">{error.subcategory}</div>
                  )}
                </div>

                {/* Restaurant */}
                <div className="col-md-4">
                  <label className="form-label" htmlFor="resturent">Restaurant</label>
                  <select
                    className={`form-select ${show && error.resturent ? "is-invalid" : ""}`}
                    id="resturent" name="resturent"
                    value={data.resturent} onChange={getInputData}
                  >
                    <option value="" disabled>Select Restaurant</option>
                    {ResturentStateData?.filter((x) => x.active).map((item) => (
                      <option key={item._id} value={item._id}>{item.name}</option>
                    ))}
                  </select>
                  {show && error.resturent && (
                    <div className="text-danger small mt-1">{error.resturent}</div>
                  )}
                </div>

                {/* Variants: Half / Full pricing */}
                <div className="col-12">
                  <label className="form-label d-block">Variant Pricing</label>
                  <div className="row g-3">
                    {data.variants.map((variant, index) => (
                      <div className="col-md-6" key={variant.name}>
                        <div className="border rounded p-3 h-100">
                          <div className="d-flex align-items-center justify-content-between mb-2">
                            <span className="fw-semibold">{variant.name}</span>
                            <div className="form-check form-switch mb-0">
                              <input
                                className="form-check-input"
                                type="checkbox"
                                role="switch"
                                id={`variant-available-${index}`}
                                checked={variant.available}
                                onChange={(e) =>
                                  getVariantData(index, "available", e.target.checked)
                                }
                              />
                              <label
                                className="form-check-label small text-muted"
                                htmlFor={`variant-available-${index}`}
                              >
                                {variant.available ? "Available" : "Unavailable"}
                              </label>
                            </div>
                          </div>
                          <input
                            className={`form-control ${
                              show && error.variants && variant.available ? "is-invalid" : ""
                            }`}
                            type="number"
                            min="0"
                            placeholder={`${variant.name} Price (₹)`}
                            value={variant.price}
                            disabled={!variant.available}
                            onChange={(e) =>
                              getVariantData(index, "price", e.target.value)
                            }
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                  {show && error.variants && (
                    <div className="text-danger small mt-1">{error.variants}</div>
                  )}
                </div>

                {/* Discount — standalone field on the schema, applied to every variant */}
                <div className="col-md-4">
                  <label className="form-label" htmlFor="discount">Discount (%)</label>
                  <input
                    className="form-control"
                    id="discount" type="number" name="discount"
                    min="0" max="100"
                    value={data.discount} onChange={getInputData}
                    placeholder="Enter Discount"
                  />
                  <div className="text-muted small mt-1">
                    Optional. Final price per variant is calculated automatically.
                  </div>
                </div>

                {/* Description */}
                <div className="col-12">
                  <label className="form-label">Description</label>
                  <ReactQuill
                    theme="snow"
                    value={data.description}
                    onChange={(value) => setData((old) => ({ ...old, description: value }))}
                    style={{ minHeight: 250 }}
                    className="quill-editor"
                  />
                </div>

                {/* Image Upload */}
                <div className="col-md-6">
                  <label className="form-label" htmlFor="pic">
                    Replace Image
                    <span className="text-muted fw-normal ms-1">(leave blank to keep current)</span>
                  </label>
                  <input
                    className={`form-control ${show && error.pic ? "is-invalid" : ""}`}
                    id="pic" type="file" name="pic"
                    accept="image/*"
                    onChange={getInputData}
                  />
                  {show && error.pic && <div className="text-danger small mt-1">{error.pic}</div>}
                </div>

                {/* Availability */}
                <div className="col-md-3">
                  <label className="form-label" htmlFor="availability">Availability</label>
                  <select
                    className="form-select" id="availability" name="availability"
                    value={data.availability ? "1" : "0"} onChange={getInputData}
                  >
                    <option value="1">Available</option>
                    <option value="0">Unavailable</option>
                  </select>
                </div>

                {/* Status */}
                <div className="col-md-3">
                  <label className="form-label" htmlFor="active">Status</label>
                  <select
                    className="form-select" id="active" name="active"
                    value={data.active ? "1" : "0"} onChange={getInputData}
                  >
                    <option value="1">Active</option>
                    <option value="0">Inactive</option>
                  </select>
                </div>

                {/* Current / Preview Image */}
                <div className="col-12">
                  <label className="form-label">
                    {data.pic ? "New Image Preview" : "Current Image"}
                  </label>
                  {previewSrc ? (
                    <div style={{ width: 120, height: 90 }}>
                      <img
                        src={previewSrc}
                        alt="dish"
                        className="rounded border w-100 h-100"
                        style={{ objectFit: "cover" }}
                      />
                    </div>
                  ) : (
                    <p className="text-muted small mb-0">No image available.</p>
                  )}
                </div>

              </div>

              <div className="d-flex flex-wrap justify-content-end gap-2 mt-4">
                <Link className="btn btn-outline-secondary" to="/product">Cancel</Link>
                <button className="btn btn-primary" type="button" onClick={postSubmit}>
                  <i className="bi bi-check-circle" aria-hidden="true"></i>{" "}
                  Update Dish
                </button>
              </div>
            </div>
          </div>

          <div className="col-12 col-xl-4">
            <div className="panel h-100">
              <h2 className="h5 mb-3 section-title">
                <i className="bi bi-list-check" aria-hidden="true"></i>
                <span>Update Checklist</span>
              </h2>
              <div className="activity-list">
                {checklist.map(({ dot, title, body }) => (
                  <div key={title} className="activity-item">
                    <span className={`activity-dot ${dot}`}></span>
                    <div>
                      <p className="mb-1 fw-semibold">{title}</p>
                      <p className="text-muted small mb-0">{body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}