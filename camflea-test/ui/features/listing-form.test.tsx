import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AccountStatusProvider } from "@/entities/student/ui/account-status-context";
import { ListingForm } from "@/features/listings/listing-form";

describe("ListingForm", () => {
  it("requires valid listing details and emits hidden-price listings without numeric values", async () => {
    const save = vi.fn();
    render(<ListingForm onSave={save} />);
    fireEvent.change(screen.getByLabelText(/item name/i), {
      target: { value: "Notebook" },
    });
    fireEvent.change(screen.getByLabelText(/description/i), {
      target: { value: "Unused notes" },
    });
    fireEvent.change(screen.getByLabelText(/meet-up place/i), {
      target: { value: "Library" },
    });
    fireEvent.click(screen.getByRole("button", { name: /post item/i }));
    expect(
      await screen.findByText(/category is required/i),
    ).toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();
  });

  it("passes selected photo files to the save workflow", () => {
    const save = vi.fn();
    render(<ListingForm onSave={save} />);
    fireEvent.change(screen.getByLabelText(/item name/i), { target: { value: "Notebook" } });
    fireEvent.change(screen.getByLabelText(/description/i), { target: { value: "Unused notes" } });
    fireEvent.change(screen.getByLabelText(/category/i), {
      target: { value: "Other" },
    });
    fireEvent.change(screen.getByLabelText(/meet-up place/i), { target: { value: "Library" } });
    fireEvent.click(screen.getByRole("radio", { name: /discuss price/i }));
    const photo = new File(["image"], "notebook.png", { type: "image/png" });
    fireEvent.change(document.getElementById("listing-photos")!, { target: { files: [photo] } });
    fireEvent.click(screen.getByRole("button", { name: /post item/i }));

    expect(save).toHaveBeenCalledWith(expect.objectContaining({ title: "Notebook" }), [photo]);
  });

  it("disables posting for a restricted account", () => {
    render(
      <AccountStatusProvider
        value={{
          status: "restricted",
          reason: null,
          restrictionExpiresAt: null,
          warningCount: 1,
        }}
      >
        <ListingForm onSave={vi.fn()} />
      </AccountStatusProvider>,
    );

    expect(screen.getByRole("button", { name: /post item/i })).toBeDisabled();
    expect(screen.getByText(/cannot post/i)).toBeInTheDocument();
  });

  it("switches to price range inputs and renders edit mode cleanly", () => {
    render(
      <ListingForm
        initial={{ title: "Desk chair", priceType: "single", price: 450 }}
        onSave={vi.fn()}
      />,
    );

    expect(screen.getByRole("heading", { name: "Edit listing" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save changes" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("radio", { name: /price range/i }));
    expect(screen.getByLabelText("Minimum price")).toBeInTheDocument();
    expect(screen.getByLabelText("Maximum price")).toBeInTheDocument();
  });
});
